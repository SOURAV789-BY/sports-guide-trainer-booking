import { Router } from 'express';
import Booking from '../models/Booking.js';
import Trainer from '../models/Trainer.js';
import SportExpert from '../models/SportExpert.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

async function resolveCoachProfile(requestUser) {
  if (requestUser.role === 'trainer') {
    const profiles = await Trainer.find({ userId: requestUser.userId }).select('_id');
    return profiles.length > 0
      ? { profileIds: profiles.map((profile) => profile.id), bookingType: 'trainer' }
      : null;
  }

  if (requestUser.role === 'expert') {
    const profiles = await SportExpert.find({ userId: requestUser.userId }).select('_id');
    return profiles.length > 0
      ? { profileIds: profiles.map((profile) => profile.id), bookingType: 'expert' }
      : null;
  }

  return null;
}

function emitToUser(request, userId, event, data) {
  const io = request.app.locals.io;
  const onlineUsers = request.app.locals.onlineUsers;
  if (!io || !onlineUsers) return;

  // Ensure string comparison — userId from JWT and onlineUsers keys are strings
  const targetId = String(userId);
  const socketId = onlineUsers.get(targetId);
  console.log(`[Socket] Emitting "${event}" to user ${targetId}, socketId: ${socketId || 'OFFLINE'}`);
  if (socketId) {
    io.to(socketId).emit(event, data);
  }
}

router.get('/', authenticateToken, async (_request, response) => {
  try {
    const bookings = await Booking.find({ userId: _request.user.userId }).sort({ createdAt: -1 });
    response.json(bookings);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load bookings.' });
  }
});

router.post('/', authenticateToken, async (request, response) => {
  const { trainerId, sessionDate, notes, type } = request.body;

  if (!trainerId || !sessionDate) {
    response.status(400).json({ message: 'trainerId and sessionDate are required.' });
    return;
  }

  try {
    let professional;
    let trainerName;
    let bookingType = 'trainer';
    let sessionFee = 0;

    if (type === 'expert') {
      professional = await SportExpert.findById(trainerId);
      bookingType = 'expert';
      sessionFee = professional?.hourlyPrice || 0;
    } else {
      professional = await Trainer.findById(trainerId);
      sessionFee = professional?.hourlyRate || 0;
    }

    if (!professional) {
      response.status(404).json({ message: 'Professional not found.' });
      return;
    }

    trainerName = professional.specialization || professional.areaOfExpertise;

    const booking = await Booking.create({
      userId: request.user.userId,
      trainerId: professional._id,
      trainerName,
      bookingType,
      sessionFee,
      sessionDate,
      notes: notes || '',
      status: 'Pending'
    });

    // --- Notification: notify the coach about new booking ---
    try {
      const coachUserId = String(professional.userId);
      const bookingUserId = String(request.user.userId);
      const bookingUser = await User.findById(request.user.userId).select('name');
      const customerName = bookingUser?.name || 'A customer';

      console.log(`[Booking] Created booking ${booking._id}. Coach userId: ${coachUserId}, Booking user: ${bookingUserId}`);

      // Notification for the coach
      const coachNotification = await Notification.create({
        recipientId: coachUserId,
        type: 'booking_created',
        title: 'New Booking Request',
        message: `${customerName} booked a session for ${sessionDate}.`,
        bookingId: booking._id
      });

      // Notification for the booking user (confirmation)
      const userNotification = await Notification.create({
        recipientId: bookingUserId,
        type: 'booking_created',
        title: 'Booking Submitted',
        message: `Your ${trainerName} session for ${sessionDate} has been submitted. Waiting for coach approval.`,
        bookingId: booking._id
      });

      emitToUser(request, coachUserId, 'new_notification', coachNotification);
      emitToUser(request, coachUserId, 'booking_update', { action: 'created', booking });
      emitToUser(request, bookingUserId, 'new_notification', userNotification);
      emitToUser(request, bookingUserId, 'booking_update', { action: 'created', booking });
    } catch (notificationError) {
      console.error('Failed to send booking notification:', notificationError.message, notificationError.stack);
    }

    response.status(201).json(booking);
  } catch (error) {
    const isInvalidId = error.name === 'CastError';
    response.status(isInvalidId ? 400 : 500).json({
      message: isInvalidId ? 'Invalid professional ID.' : 'Unable to create booking.'
    });
  }
});

router.get('/coach/live', authenticateToken, async (request, response) => {
  try {
    const coachProfile = await resolveCoachProfile(request.user);

    if (!coachProfile) {
      response.status(403).json({ message: 'Coach access required.' });
      return;
    }

    const incomingBookings = await Booking.find({
      trainerId: { $in: coachProfile.profileIds },
      bookingType: coachProfile.bookingType
    })
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });

    response.json(incomingBookings);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load coach bookings.' });
  }
});

router.put('/coach/:id/status', authenticateToken, async (request, response) => {
  const { status, coachMessage } = request.body;

  if (!['Accepted', 'Rejected'].includes(status)) {
    response.status(400).json({ message: 'Status must be Accepted or Rejected.' });
    return;
  }

  try {
    const coachProfile = await resolveCoachProfile(request.user);

    if (!coachProfile) {
      response.status(403).json({ message: 'Coach access required.' });
      return;
    }

    const booking = await Booking.findById(request.params.id);

    if (!booking) {
      response.status(404).json({ message: 'Booking not found.' });
      return;
    }

    const canManage =
      coachProfile.profileIds.includes(booking.trainerId.toString()) &&
      booking.bookingType === coachProfile.bookingType;

    if (!canManage) {
      response.status(403).json({ message: 'You are not allowed to update this booking.' });
      return;
    }

    booking.status = status;
    booking.coachMessage = coachMessage || '';
    await booking.save();

    // --- Notification: notify the booking user about status change ---
    try {
      const bookingUserId = String(booking.userId);
      const coachUserId = String(request.user.userId);
      const notificationType = status === 'Accepted' ? 'booking_accepted' : 'booking_rejected';
      const statusText = status === 'Accepted' ? 'accepted' : 'rejected';

      console.log(`[Booking] Status update ${booking._id} -> ${status}. Notifying user: ${bookingUserId}`);

      const notification = await Notification.create({
        recipientId: bookingUserId,
        type: notificationType,
        title: `Booking ${status}`,
        message: `Your ${booking.trainerName} session on ${booking.sessionDate} has been ${statusText}.${coachMessage ? ` Coach note: ${coachMessage}` : ''}`,
        bookingId: booking._id
      });

      emitToUser(request, bookingUserId, 'new_notification', notification);
      emitToUser(request, bookingUserId, 'booking_update', { action: statusText, booking });
      emitToUser(request, coachUserId, 'booking_update', { action: statusText, booking });
    } catch (notificationError) {
      console.error('Failed to send status notification:', notificationError.message, notificationError.stack);
    }

    response.json(booking);
  } catch (error) {
    const isInvalidId = error.name === 'CastError';
    response.status(isInvalidId ? 400 : 500).json({
      message: isInvalidId ? 'Invalid booking ID.' : 'Unable to update booking status.'
    });
  }
});

router.get('/coach/analytics', authenticateToken, async (request, response) => {
  try {
    const coachProfile = await resolveCoachProfile(request.user);

    if (!coachProfile) {
      response.status(403).json({ message: 'Coach access required.' });
      return;
    }

    const coachBookings = await Booking.find({
      trainerId: { $in: coachProfile.profileIds },
      bookingType: coachProfile.bookingType
    }).sort({ createdAt: -1 });

    const acceptedBookings = coachBookings.filter((booking) => booking.status === 'Accepted');
    const totalEarnings = acceptedBookings.reduce((sum, booking) => sum + (booking.sessionFee || 0), 0);

    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyEarnings = acceptedBookings
      .filter((booking) => booking.sessionDate?.slice(0, 7) === currentMonth)
      .reduce((sum, booking) => sum + (booking.sessionFee || 0), 0);

    const byMonthMap = new Map();
    for (const booking of acceptedBookings) {
      const monthKey = booking.sessionDate?.slice(0, 7) || 'Unknown';
      byMonthMap.set(monthKey, (byMonthMap.get(monthKey) || 0) + (booking.sessionFee || 0));
    }

    const monthlySeries = [...byMonthMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, earnings]) => ({ month, earnings }));

    const statusSummary = {
      pending: coachBookings.filter((booking) => booking.status === 'Pending').length,
      accepted: acceptedBookings.length,
      rejected: coachBookings.filter((booking) => booking.status === 'Rejected').length
    };

    response.json({
      totalBookings: coachBookings.length,
      totalEarnings,
      monthlyEarnings,
      statusSummary,
      monthlySeries
    });
  } catch (error) {
    response.status(500).json({ message: 'Unable to load analytics.' });
  }
});

export default router;
