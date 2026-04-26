import Booking from '../models/Booking.js';
import Notification from '../models/Notification.js';
import Trainer from '../models/Trainer.js';
import SportExpert from '../models/SportExpert.js';

let ioInstance = null;
let onlineUsersMap = null;

export function initReminderScheduler(io, onlineUsers) {
  ioInstance = io;
  onlineUsersMap = onlineUsers;

  // Run reminder check every 60 seconds
  setInterval(checkAndSendReminders, 60 * 1000);
  console.log('Session reminder scheduler started (checks every 60s).');
}

async function checkAndSendReminders() {
  try {
    const now = new Date();
    const tomorrowStart = new Date(now);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);
    const tomorrowDateString = tomorrowStart.toISOString().slice(0, 10);

    const todayDateString = now.toISOString().slice(0, 10);

    // Find accepted bookings where session is tomorrow and day reminder not sent
    const tomorrowBookings = await Booking.find({
      status: 'Accepted',
      sessionDate: tomorrowDateString,
      'remindersSent.day': { $ne: true }
    });

    for (const booking of tomorrowBookings) {
      await sendReminder(booking, 'Your session is scheduled for tomorrow!', 'day');
    }

    // Find accepted bookings where session is today and today reminder not sent
    const todayBookings = await Booking.find({
      status: 'Accepted',
      sessionDate: todayDateString,
      'remindersSent.today': { $ne: true }
    });

    for (const booking of todayBookings) {
      await sendReminder(booking, 'Your session is scheduled for today!', 'today');
    }
  } catch (error) {
    console.error('Reminder scheduler error:', error.message);
  }
}

async function sendReminder(booking, reminderText, reminderType) {
  try {
    // Find the coach's userId
    let coachUserId = null;
    if (booking.bookingType === 'trainer') {
      const trainer = await Trainer.findById(booking.trainerId).select('userId');
      coachUserId = trainer?.userId?.toString() || null;
    } else {
      const expert = await SportExpert.findById(booking.trainerId).select('userId');
      coachUserId = expert?.userId?.toString() || null;
    }

    const bookingUserId = booking.userId.toString();

    // Create notification for the booking user
    const userNotification = await Notification.create({
      recipientId: bookingUserId,
      type: 'session_reminder',
      title: 'Session Reminder',
      message: `${reminderText} (${booking.trainerName} — ${booking.sessionDate})`,
      bookingId: booking._id
    });

    emitToUser(bookingUserId, userNotification);

    // Create notification for the coach
    if (coachUserId) {
      const coachNotification = await Notification.create({
        recipientId: coachUserId,
        type: 'session_reminder',
        title: 'Session Reminder',
        message: `${reminderText} (Session on ${booking.sessionDate})`,
        bookingId: booking._id
      });

      emitToUser(coachUserId, coachNotification);
    }

    // Mark reminder as sent
    if (!booking.remindersSent) {
      booking.remindersSent = {};
    }
    booking.remindersSent[reminderType] = true;
    booking.markModified('remindersSent');
    await booking.save();
  } catch (error) {
    console.error('Failed to send reminder for booking:', booking._id, error.message);
  }
}

function emitToUser(userId, notification) {
  if (!ioInstance || !onlineUsersMap) return;

  const targetId = String(userId);
  const socketId = onlineUsersMap.get(targetId);
  console.log(`[Reminder] Emitting notification to ${targetId}, socketId: ${socketId || 'OFFLINE'}`);
  
  if (socketId) {
    ioInstance.to(socketId).emit('new_notification', notification);
  }
}
