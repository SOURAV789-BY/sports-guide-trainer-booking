import express from 'express';
import Trainer from '../models/Trainer.js';
import SportExpert from '../models/SportExpert.js';

const router = express.Router();

// PATCH /api/trainers/:id/approve
router.patch('/trainers/:id/approve', async (req, res) => {
  try {
    const trainer = await Trainer.findByIdAndUpdate(
      req.params.id,
      { verification: 'Approved' },
      { new: true }
    );
    if (!trainer) {
      return res.status(404).json({ error: 'Trainer not found' });
    }
    return res.json({ success: true, trainer });
  } catch (err) {
    console.error('Approve trainer error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// PATCH /api/experts/:id/approve
router.patch('/experts/:id/approve', async (req, res) => {
  try {
    const expert = await SportExpert.findByIdAndUpdate(
      req.params.id,
      { verification: 'Approved' },
      { new: true }
    );
    if (!expert) {
      return res.status(404).json({ error: 'Expert not found' });
    }
    return res.json({ success: true, expert });
  } catch (err) {
    console.error('Approve expert error:', err);
    return res.status(500).json({ error: err.message });
  }
});

export default router;