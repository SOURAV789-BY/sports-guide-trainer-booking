import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
      required: true
    },
    trainerName: {
      type: String,
      required: true,
      trim: true
    },
    bookingType: {
      type: String,
      enum: ['trainer', 'expert'],
      default: 'trainer'
    },
    sessionFee: {
      type: Number,
      default: 0,
      min: 0
    },
    sessionDate: {
      type: String,
      required: true
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      default: 'Pending',
      trim: true
    },
    coachMessage: {
      type: String,
      default: '',
      trim: true
    },
    remindersSent: {
      type: Object,
      default: { day: false, today: false }
    }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returnedObject) => {
        returnedObject.id = returnedObject._id.toString();
        returnedObject.userId = returnedObject.userId.toString();
        returnedObject.trainerId = returnedObject.trainerId.toString();
        delete returnedObject._id;
      }
    }
  }
);

export default mongoose.model('Booking', bookingSchema);
