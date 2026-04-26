import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    type: {
      type: String,
      enum: ['booking_created', 'booking_accepted', 'booking_rejected', 'session_reminder'],
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null
    },
    read: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returnedObject) => {
        returnedObject.id = returnedObject._id.toString();
        returnedObject.recipientId = returnedObject.recipientId.toString();
        if (returnedObject.bookingId) {
          returnedObject.bookingId = returnedObject.bookingId.toString();
        }
        delete returnedObject._id;
      }
    }
  }
);

export default mongoose.model('Notification', notificationSchema);
