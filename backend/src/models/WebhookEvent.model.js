import mongoose, { Schema } from 'mongoose';

const webhookEventSchema = new Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    gateway: {
      type: String,
      enum: ['razorpay', 'stripe', 'clerk'],
      required: true
    },
    eventType: {
      type: String
    },
    status: {
      type: String,
      enum: ['processed', 'duplicate', 'failed'],
      default: 'processed'
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 60 * 60 * 24 * 7 // Automatically purged by MongoDB after 7 days
    }
  },
  { timestamps: true }
);

export const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);
export default WebhookEvent;
