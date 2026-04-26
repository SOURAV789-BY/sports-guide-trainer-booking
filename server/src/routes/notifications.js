import { Router } from 'express';
import Notification from '../models/Notification.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, async (request, response) => {
  try {
    const notifications = await Notification.find({ recipientId: request.user.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    response.json(notifications);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load notifications.' });
  }
});

router.put('/:id/read', authenticateToken, async (request, response) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: request.params.id, recipientId: request.user.userId },
      { read: true },
      { new: true }
    );

    if (!notification) {
      response.status(404).json({ message: 'Notification not found.' });
      return;
    }

    response.json(notification);
  } catch (error) {
    const isInvalidId = error.name === 'CastError';
    response.status(isInvalidId ? 400 : 500).json({
      message: isInvalidId ? 'Invalid notification ID.' : 'Unable to update notification.'
    });
  }
});

router.put('/read-all', authenticateToken, async (request, response) => {
  try {
    await Notification.updateMany(
      { recipientId: request.user.userId, read: false },
      { read: true }
    );
    response.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    response.status(500).json({ message: 'Unable to mark notifications as read.' });
  }
});

router.delete('/:id', authenticateToken, async (request, response) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: request.params.id,
      recipientId: request.user.userId
    });

    if (!notification) {
      response.status(404).json({ message: 'Notification not found.' });
      return;
    }

    response.json({ message: 'Notification deleted.' });
  } catch (error) {
    const isInvalidId = error.name === 'CastError';
    response.status(isInvalidId ? 400 : 500).json({
      message: isInvalidId ? 'Invalid notification ID.' : 'Unable to delete notification.'
    });
  }
});

export default router;
