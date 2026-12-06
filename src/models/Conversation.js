import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  speaker: {
    type: String,
    required: [true, 'Speaker is required'],
    enum: ['agent', 'customer'],
  },
  text: {
    type: String,
    required: [true, 'Message text is required'],
    trim: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  conversationId: {
    type: String,
    required: [true, 'Conversation ID is required'],
    unique: true,
    index: true,
  },
  voiceAgentId: {
    type: String,
    required: [true, 'Voice agent ID is required'],
    index: true,
  },
  customerId: {
    type: String,
    required: [true, 'Customer ID is required'],
    index: true,
  },
  transcript: {
    type: String,
    required: [true, 'Transcript is required'],
    maxlength: [50000, 'Transcript exceeds maximum length of 50000 characters'],
  },
  messages: [messageSchema],
  metadata: {
    duration: Number,
    channel: String,
    language: {
      type: String,
      default: 'en',
    },
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
    index: true,
  },
  processingStartedAt: Date,
  processingCompletedAt: Date,
  idempotencyKey: {
    type: String,
    sparse: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Indexes for query performance
conversationSchema.index({ createdAt: -1 });
conversationSchema.index({ status: 1, createdAt: -1 });
conversationSchema.index({ voiceAgentId: 1, createdAt: -1 });

// Pre-save middleware
conversationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

export const Conversation = mongoose.model('Conversation', conversationSchema);
