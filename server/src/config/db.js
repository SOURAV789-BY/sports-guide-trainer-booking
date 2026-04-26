import mongoose from 'mongoose';

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sports-guide-hub';

export default async function connectToDatabase() {
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');
}
