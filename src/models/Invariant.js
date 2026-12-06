import mongoose from 'mongoose';

const invariantSchema = new mongoose.Schema({
  invariantId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  conversationId: {
    type: String,
    required: [true, 'Conversation ID is required'],
    ref: 'Conversation',
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Invariant name is required'],
  },
  description: {
    type: String,
    required: [true, 'Invariant description is required'],
  },
  rule: {
    type: String,
    required: [true, 'Invariant rule is required'],
  },
  status: {
    type: String,
    required: true,
    enum: ['pass', 'fail', 'warning'],
    index: true,
  },
  severity: {
    type: String,
    required: true,
    enum: ['low', 'medium', 'high', 'critical'],
  },
  evidence: {
    passed: {
      type: Boolean,
      required: true,
    },
    details: {
      type: String,
      required: true,
    },
    supportingData: mongoose.Schema.Types.Mixed,
  },
  verificationTimestamp: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
}, {
  timestamps: true,
});

// Compound indexes
invariantSchema.index({ conversationId: 1, status: 1 });
invariantSchema.index({ status: 1, createdAt: -1 });

export const Invariant = mongoose.model('Invariant', invariantSchema);
