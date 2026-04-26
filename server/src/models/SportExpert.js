import mongoose from 'mongoose';

const sportExpertSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    sportType: {
      type: String,
      required: true,
      trim: true
    },
    areaOfExpertise: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      default: 'General',
      trim: true
    },
    classLevel: {
      type: String,
      default: 'All Levels',
      trim: true
    },
    bio: {
      type: String,
      default: '',
      trim: true
    },
    location: {
      type: String,
      default: '',
      trim: true
    },
    latitude: {
      type: Number,
      default: null
    },
    longitude: {
      type: Number,
      default: null
    },
    hourlyPrice: {
      type: Number,
      required: true,
      min: 0
    },
    availability: {
      type: String,
      required: true,
      trim: true
    },
    qualifications: {
      type: [String],
      default: []
    },
    achievements: {
      type: [String],
      default: []
    },
    photoUrl: {
      type: String,
      default: null
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    verification: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending'
    }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returnedObject) => {
        returnedObject.id = returnedObject._id.toString();
        returnedObject.userId = returnedObject.userId.toString();
        delete returnedObject._id;
      }
    }
  }
);

export default mongoose.model('SportExpert', sportExpertSchema);
