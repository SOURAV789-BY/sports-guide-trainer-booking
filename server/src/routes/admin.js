import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import User from '../models/User.js';
import Trainer from '../models/Trainer.js';
import SportExpert from '../models/SportExpert.js';

const router = Router();

function requireAdmin(request, response, next) {
  if (request.user.role !== 'admin') {
    response.status(403).json({ message: 'Admin access required.' });
    return;
  }
  next();
}

router.get('/users', authenticateToken, requireAdmin, async (_request, response) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    response.json(users);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load users.' });
  }
});

router.get('/trainers-pending', authenticateToken, requireAdmin, async (_request, response) => {
  try {
    const trainers = await Trainer.find({ verification: 'Pending' }).sort({ createdAt: -1 });
    response.json(trainers);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load pending trainers.' });
  }
});

router.get('/experts-pending', authenticateToken, requireAdmin, async (_request, response) => {
  try {
    const experts = await SportExpert.find({ verification: 'Pending' }).sort({ createdAt: -1 });
    response.json(experts);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load pending experts.' });
  }
});

router.put('/verify-trainer/:id', authenticateToken, requireAdmin, async (request, response) => {
  const { verification } = request.body;

  if (!verification || !['Approved', 'Rejected'].includes(verification)) {
    response.status(400).json({ message: 'Valid verification status required.' });
    return;
  }

  try {
    const trainer = await Trainer.findByIdAndUpdate(
      request.params.id,
      { verification },
      { new: true }
    );

    if (!trainer) {
      response.status(404).json({ message: 'Trainer not found.' });
      return;
    }

    response.json(trainer);
  } catch (error) {
    response.status(500).json({ message: 'Unable to verify trainer.' });
  }
});

router.put('/verify-expert/:id', authenticateToken, requireAdmin, async (request, response) => {
  const { verification } = request.body;

  if (!verification || !['Approved', 'Rejected'].includes(verification)) {
    response.status(400).json({ message: 'Valid verification status required.' });
    return;
  }

  try {
    const expert = await SportExpert.findByIdAndUpdate(
      request.params.id,
      { verification },
      { new: true }
    );

    if (!expert) {
      response.status(404).json({ message: 'Expert not found.' });
      return;
    }

    response.json(expert);
  } catch (error) {
    response.status(500).json({ message: 'Unable to verify expert.' });
  }
});

router.delete('/user/:id', authenticateToken, requireAdmin, async (request, response) => {
  try {
    const user = await User.findByIdAndDelete(request.params.id);

    if (!user) {
      response.status(404).json({ message: 'User not found.' });
      return;
    }

    if (user.role === 'trainer') {
      await Trainer.deleteOne({ userId: user.id });
    } else if (user.role === 'expert') {
      await SportExpert.deleteOne({ userId: user.id });
    }

    response.json({ message: 'User deleted successfully.' });
  } catch (error) {
    response.status(500).json({ message: 'Unable to delete user.' });
  }
});

export default router;
