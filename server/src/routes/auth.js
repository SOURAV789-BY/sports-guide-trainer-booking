import { Router } from 'express';
import User from '../models/User.js';
import Trainer from '../models/Trainer.js';
import SportExpert from '../models/SportExpert.js';
import { createToken } from '../middleware/auth.js';

const router = Router();

/* ================= SIGNUP ================= */
router.post('/signup', async (request, response) => {
  const { email, password, name, phone, role } = request.body;

  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';

  /* ===== VALIDATIONS ===== */

  if (!normalizedEmail || !password || !normalizedName || !normalizedPhone) {
    return response.status(400).json({
      message: 'Name, phone, email and password are required.'
    });
  }

  if (password.length < 6) {
    return response.status(400).json({
      message: 'Password must be at least 6 characters.'
    });
  }

  // ✅ NAME VALIDATION (ONLY ALPHABETS + SPACE)
  const nameRegex = /^[A-Za-z\s]+$/;

  if (!nameRegex.test(normalizedName)) {
    return response.status(400).json({
      message: 'Name must contain only alphabets (no numbers or special characters).'
    });
  }

  try {
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return response.status(409).json({
        message: 'Email already in use.'
      });
    }

    const userRole = ['trainer', 'expert'].includes(role) ? role : 'user';

    const user = await User.create({
      email: normalizedEmail,
      password,
      name: normalizedName,
      phone: normalizedPhone,
      role: userRole
    });

    const token = createToken(user.id, user.role);

    return response.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role
      }
    });

  } catch (error) {
    return response.status(500).json({
      message: 'Unable to create account.'
    });
  }
});

/* ================= LOGIN ================= */
router.post('/login', async (request, response) => {
  const { email, password } = request.body;

  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!normalizedEmail || !password) {
    return response.status(400).json({
      message: 'Email and password are required.'
    });
  }

  try {
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return response.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return response.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const token = createToken(user.id, user.role);

    return response.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role
      }
    });

  } catch (error) {
    return response.status(500).json({
      message: 'Unable to login.'
    });
  }
});

/* ================= TRAINER PROFILE ================= */
router.post('/trainer-profile', async (request, response) => {
  const {
    userId,
    specialization,
    experience,
    bio,
    hourlyRate,
    availability,
    certifications
  } = request.body;

  if (!userId || !specialization || experience === undefined || !hourlyRate || !availability) {
    return response.status(400).json({
      message: 'All required fields must be provided.'
    });
  }

  try {
    const existingProfile = await Trainer.findOne({ userId });

    if (existingProfile) {
      return response.status(409).json({
        message: 'Trainer profile already exists for this user.'
      });
    }

    const trainer = await Trainer.create({
      userId,
      specialization,
      experience,
      bio: bio || '',
      hourlyRate,
      availability,
      certifications: certifications || []
    });

    return response.status(201).json(trainer);

  } catch (error) {
    return response.status(500).json({
      message: 'Unable to create trainer profile.'
    });
  }
});

/* ================= EXPERT PROFILE ================= */
router.post('/expert-profile', async (request, response) => {
  const {
    userId,
    sportType,
    areaOfExpertise,
    bio,
    hourlyPrice,
    availability,
    qualifications,
    achievements
  } = request.body;

  if (!userId || !sportType || !areaOfExpertise || !hourlyPrice || !availability) {
    return response.status(400).json({
      message: 'All required fields must be provided.'
    });
  }

  try {
    const existingProfile = await SportExpert.findOne({ userId });

    if (existingProfile) {
      return response.status(409).json({
        message: 'Expert profile already exists for this user.'
      });
    }

    const expert = await SportExpert.create({
      userId,
      sportType,
      areaOfExpertise,
      bio: bio || '',
      hourlyPrice,
      availability,
      qualifications: qualifications || [],
      achievements: achievements || []
    });

    return response.status(201).json(expert);

  } catch (error) {
    return response.status(500).json({
      message: 'Unable to create expert profile.'
    });
  }
});

export default router;