import { Router } from 'express';
import SportExpert from '../models/SportExpert.js';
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
  const expertise = request.query.expertise?.trim();
  const category = request.query.category?.trim();
  const classLevel = request.query.classLevel?.trim();
  const location = request.query.location?.trim();
  const query = { verification: { $in: ['Pending', 'Approved'] } };

  if (sport) {
    query.sportType = { $regex: sport, $options: 'i' };
  }

  if (expertise) {
    query.areaOfExpertise = { $regex: expertise, $options: 'i' };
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
    const experts = await SportExpert.find(query).sort({ rating: -1 });
    response.json(experts);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load experts.' });
  }
});

router.get('/me/profile', authenticateToken, async (request, response) => {
  try {
    const expert = await SportExpert.findOne({ userId: request.user.userId }).sort({ createdAt: -1 });

    if (!expert) {
      response.status(404).json({ message: 'Expert profile not found for this account.' });
      return;
    }

    response.json(expert);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load expert profile.' });
  }
});

router.get('/me/listings', authenticateToken, async (request, response) => {
  try {
    const listings = await SportExpert.find({ userId: request.user.userId }).sort({ createdAt: -1 });
    response.json(listings);
  } catch (error) {
    response.status(500).json({ message: 'Unable to load expert listings.' });
  }
});

router.post('/', authenticateToken, profilePhotoUpload.single('photo'), async (request, response) => {
  const {
    sportType,
    areaOfExpertise,
    bio,
    hourlyPrice,
    fee,
    availability,
    qualifications,
    achievements,
    photoUrl,
    category,
    classLevel,
    location,
    latitude,
    longitude
  } = request.body;

  const resolvedHourlyPrice = Number(hourlyPrice ?? fee);

  if (!sportType || !areaOfExpertise || Number.isNaN(resolvedHourlyPrice) || !availability) {
    response.status(400).json({
      message: 'Sport type, area of expertise, availability and fee are required.'
    });
    return;
  }

  try {
    const uploadedPhotoUrl = resolveUploadedPhotoUrl(request);
    const expert = await SportExpert.create({
      userId: request.user.userId,
      sportType: sportType.trim(),
      areaOfExpertise: areaOfExpertise.trim(),
      bio: bio?.trim() || '',
      location: location?.trim() || '',
      latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null,
      hourlyPrice: resolvedHourlyPrice,
      availability: availability.trim(),
      category: category?.trim() || 'General',
      classLevel: classLevel?.trim() || 'All Levels',
      qualifications: parseStringList(qualifications ?? request.body.qualificationsText),
      achievements: parseStringList(achievements ?? request.body.achievementsText),
      photoUrl: uploadedPhotoUrl || photoUrl?.trim() || null
    });

    await User.findByIdAndUpdate(request.user.userId, { role: 'expert' });
    response.status(201).json(expert);
  } catch (error) {
    response.status(500).json({ message: 'Unable to register expert profile.' });
  }
});

router.get('/:id', async (request, response) => {
  try {
    const expert = await SportExpert.findById(request.params.id);

    if (!expert) {
      response.status(404).json({ message: 'Expert not found.' });
      return;
    }

    response.json(expert);
  } catch (error) {
    const isInvalidId = error.name === 'CastError';
    response.status(isInvalidId ? 400 : 500).json({
      message: isInvalidId ? 'Invalid expert ID.' : 'Unable to load expert.'
    });
  }
});

router.put('/:id', authenticateToken, profilePhotoUpload.single('photo'), async (request, response) => {
  const {
    bio,
    availability,
    qualifications,
    achievements,
    hourlyPrice,
    sportType,
    areaOfExpertise,
    photoUrl,
    category,
    classLevel,
    location,
    latitude,
    longitude
  } = request.body;

  try {
    const expert = await SportExpert.findById(request.params.id);

    if (!expert) {
      response.status(404).json({ message: 'Expert not found.' });
      return;
    }

    const canEdit = request.user.role === 'admin' || expert.userId.toString() === request.user.userId;
    if (!canEdit) {
      response.status(403).json({ message: 'You are not allowed to update this expert profile.' });
      return;
    }

    const updateData = {};
    if (sportType !== undefined) updateData.sportType = sportType;
    if (areaOfExpertise !== undefined) updateData.areaOfExpertise = areaOfExpertise;
    if (category !== undefined) updateData.category = category;
    if (classLevel !== undefined) updateData.classLevel = classLevel;
    if (location !== undefined) updateData.location = location;
    if (latitude !== undefined) updateData.latitude = Number(latitude);
    if (longitude !== undefined) updateData.longitude = Number(longitude);
    if (bio !== undefined) updateData.bio = bio;
    if (availability !== undefined) updateData.availability = availability;
    if (qualifications !== undefined || request.body.qualificationsText !== undefined) {
      updateData.qualifications = parseStringList(qualifications ?? request.body.qualificationsText);
    }
    if (achievements !== undefined || request.body.achievementsText !== undefined) {
      updateData.achievements = parseStringList(achievements ?? request.body.achievementsText);
    }
    if (hourlyPrice !== undefined) updateData.hourlyPrice = Number(hourlyPrice);

    const uploadedPhotoUrl = resolveUploadedPhotoUrl(request);
    if (uploadedPhotoUrl) {
      updateData.photoUrl = uploadedPhotoUrl;
    } else if (photoUrl !== undefined) {
      updateData.photoUrl = photoUrl?.trim() || null;
    }

    const updatedExpert = await SportExpert.findByIdAndUpdate(request.params.id, updateData, {
      new: true,
      runValidators: true
    });

    response.json(updatedExpert);
  } catch (error) {
    const isInvalidId = error.name === 'CastError';
    response.status(isInvalidId ? 400 : 500).json({
      message: isInvalidId ? 'Invalid expert ID.' : 'Unable to update expert.'
    });
  }
});

export default router;
