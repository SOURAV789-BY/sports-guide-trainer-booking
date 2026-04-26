import { Router } from 'express';
import Trainer from '../models/Trainer.js';
import User from '../models/User.js';
import { authenticateToken } from '../middleware/auth.js';
import { profilePhotoUpload } from '../middleware/upload.js';

const router = Router();

function parseStringList(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value !== 'string') return [];
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function resolveUploadedPhotoUrl(request) {
  if (!request.file) return undefined;
  return `${request.protocol}://${request.get('host')}/uploads/profiles/${request.file.filename}`;
}

router.get('/', async (request, response) => {
  const sport = request.query.sport?.trim();
  const category = request.query.category?.trim();
  const classLevel = request.query.classLevel?.trim();
  const location = request.query.location?.trim();
  const query = { verification: { $in: ['Pending', 'Approved'] } };

  if (sport) {
    query.specialization = { $regex: sport, $options: 'i' };
  }

  if (category) {
    query.category = { $regex: category, $options: 'i' };
  }

  if (classLevel) {
    query.classLevel = { $regex: classLevel, $options: 'i' };
  }

  if (location) {
    query.location = { $regex: location, $options: 'i' };
  }

  try {
    const trainers = await Trainer.find(query).sort({ rating: -1 });
    response.json(trainers);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load trainers.' });
  }
});

router.get('/me/profile', authenticateToken, async (request, response) => {
  try {
    const trainer = await Trainer.findOne({ userId: request.user.userId }).sort({ createdAt: -1 });

    if (!trainer) {
      response.status(404).json({ message: 'Trainer profile not found for this account.' });
      return;
    }

    response.json(trainer);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load trainer profile.' });
  }
});

router.get('/me/listings', authenticateToken, async (request, response) => {
  try {
    const listings = await Trainer.find({ userId: request.user.userId }).sort({ createdAt: -1 });
    response.json(listings);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load trainer listings.' });
  }
});

router.get('/:id', async (request, response) => {
  try {
    const trainer = await Trainer.findById(request.params.id);

    if (!trainer) {
      response.status(404).json({ message: 'Trainer not found.' });
      return;
    }

    response.json(trainer);
  } catch (error) {
    const isInvalidId = error.name === 'CastError';
    response.status(isInvalidId ? 400 : 500).json({
      message: isInvalidId ? 'Invalid trainer ID.' : 'Unable to load trainer.'
    });
  }
});

router.post('/', authenticateToken, profilePhotoUpload.single('photo'), async (request, response) => {
  const {
    specialization,
    experience,
    availability,
    fee,
    hourlyRate,
    certifications,
    location,
    bio,
    photoUrl,
    category,
    classLevel
  } = request.body;

  const resolvedHourlyRate = Number(hourlyRate ?? fee);
  const resolvedExperience = Number(experience);

  if (!specialization || Number.isNaN(resolvedExperience) || Number.isNaN(resolvedHourlyRate) || !availability) {
    response.status(400).json({
      message: 'Specialization, experience, availability and fee are required.'
    });
    return;
  }

  try {
    const locationBio = location ? `Location: ${location}` : '';
    const uploadedPhotoUrl = resolveUploadedPhotoUrl(request);
    const trainer = await Trainer.create({
      userId: request.user.userId,
      specialization: specialization.trim(),
      experience: resolvedExperience,
      availability: availability.trim(),
      hourlyRate: resolvedHourlyRate,
      bio: bio?.trim() || locationBio,
      location: location?.trim() || '',
      latitude: request.body.latitude ? Number(request.body.latitude) : null,
      longitude: request.body.longitude ? Number(request.body.longitude) : null,
      category: category?.trim() || 'General',
      classLevel: classLevel?.trim() || 'All Levels',
      certifications: parseStringList(certifications ?? request.body.certificationsText),
      photoUrl: uploadedPhotoUrl || photoUrl?.trim() || null
    });

    await User.findByIdAndUpdate(request.user.userId, { role: 'trainer' });
    response.status(201).json(trainer);
  } catch (error) {
    response.status(500).json({ message: 'Unable to register trainer profile.' });
  }
});

router.put('/:id', authenticateToken, profilePhotoUpload.single('photo'), async (request, response) => {
  const {
    bio,
    availability,
    experience,
    certifications,
    hourlyRate,
    specialization,
    photoUrl,
    category,
    classLevel,
    location,
    latitude,
    longitude
  } = request.body;

  try {
    const trainer = await Trainer.findById(request.params.id);

    if (!trainer) {
      response.status(404).json({ message: 'Trainer not found.' });
      return;
    }

    const canEdit = request.user.role === 'admin' || trainer.userId.toString() === request.user.userId;
    if (!canEdit) {
      response.status(403).json({ message: 'You are not allowed to update this trainer profile.' });
      return;
    }

    const updateData = {};
    if (specialization !== undefined) updateData.specialization = specialization;
    if (category !== undefined) updateData.category = category;
    if (classLevel !== undefined) updateData.classLevel = classLevel;
    if (location !== undefined) updateData.location = location;
    if (latitude !== undefined) updateData.latitude = Number(latitude);
    if (longitude !== undefined) updateData.longitude = Number(longitude);
    if (bio !== undefined) updateData.bio = bio;
    if (availability !== undefined) updateData.availability = availability;
    if (experience !== undefined) updateData.experience = Number(experience);
    if (certifications !== undefined || request.body.certificationsText !== undefined) {
      updateData.certifications = parseStringList(certifications ?? request.body.certificationsText);
    }
    if (hourlyRate !== undefined) updateData.hourlyRate = Number(hourlyRate);

    const uploadedPhotoUrl = resolveUploadedPhotoUrl(request);
    if (uploadedPhotoUrl) {
      updateData.photoUrl = uploadedPhotoUrl;
    } else if (photoUrl !== undefined) {
      updateData.photoUrl = photoUrl?.trim() || null;
    }

    const updatedTrainer = await Trainer.findByIdAndUpdate(request.params.id, updateData, {
      new: true,
      runValidators: true
    });

    response.json(updatedTrainer);
  } catch (error) {
    const isInvalidId = error.name === 'CastError';
    response.status(isInvalidId ? 400 : 500).json({
      message: isInvalidId ? 'Invalid trainer ID.' : 'Unable to update trainer.'
    });
  }
});

export default router;
