import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Trainer from '../models/Trainer.js';
import SportExpert from '../models/SportExpert.js';

export default async function seedInitialData() {
  try {
    const userCount = await User.countDocuments();

    if (userCount === 0) {
      console.log('Seeding initial data...');
      const testUser = await User.create({
        email: 'user@example.com',
        password: 'password123',
        name: 'John Trainee',
        role: 'user'
      });

      const trainerUser = await User.create({
        email: 'trainer@example.com',
        password: 'password123',
        name: 'Rahul Verma',
        role: 'trainer'
      });

      const expertUser = await User.create({
        email: 'expert@example.com',
        password: 'password123',
        name: 'Sneha Iyer',
        role: 'expert'
      });

      const adminUser = await User.create({
        email: 'admin@example.com',
        password: 'password123',
        name: 'Admin User',
        role: 'admin'
      });

      await Trainer.create({
        userId: trainerUser.id,
        specialization: 'Cricket Coach',
        experience: 8,
        bio: 'Certified cricket coach with 8 years of experience.',
        hourlyRate: 800,
        availability: 'Mon, Wed, Fri',
        certifications: ['ICC Level 2', 'Sports Science Diploma'],
        verification: 'Approved',
        rating: 4.8
      });

      await SportExpert.create({
        userId: expertUser.id,
        sportType: 'Badminton',
        areaOfExpertise: 'Badminton Strategist',
        bio: 'Former national player with 10 years coaching experience.',
        hourlyPrice: 1000,
        availability: 'Tue, Thu, Sat',
        qualifications: ['National Coach Certification', 'Sports Management Degree'],
        achievements: ['National Championship Coach', 'International Training'],
        verification: 'Approved',
        rating: 4.9
      });

      console.log('Seed data created successfully');
    } else {
      console.log(`Database already has ${userCount} users, skipping seed.`);
    }
  } catch (error) {
    console.error('Error seeding data:', error.message);
    throw error;
  }
}