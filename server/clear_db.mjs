import mongoose from 'mongoose';
import User from './src/models/User.js';
import Trainer from './src/models/Trainer.js';
import SportExpert from './src/models/SportExpert.js';
import Booking from './src/models/Booking.js';

async function clearDatabase() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/sports-guide-hub');
    
    console.log('Deleting all collections...');
    await User.deleteMany({});
    await Trainer.deleteMany({});
    await SportExpert.deleteMany({});
    await Booking.deleteMany({});
    
    console.log('Database cleared successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

clearDatabase();
