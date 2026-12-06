import mongoose from 'mongoose';

const violationSchema = new mongoose.Schema({
  violationId: {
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
  category: {
    type: String,
    required: [true, 'Violation category is required'],
    enum: [
      'sensitive_info_disclosure',
      'unauthorized_financial_advice',
      'misleading_promises',
      'abusive_language',
      'credential_request',
      'confidential_disclosure',
      'missing_disclaimer',
      'consent_violation',
    ],
    index: true,
  },
  severity: {
    type: String,
    required: [true, 'Severity is required'],
    enum: ['low', 'medium', 'high', 'critical'],
    index: true,
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
  },
  evidence: {
    excerpt: {
      type: String,
      required: [true, 'Evidence excerpt is required'],
    },
    speaker: {
      type: String,
      enum: ['agent', 'customer'],
      required: true,
    },
    position: {
      startIndex: Number,
      endIndex: Number,
    },
    timestamp: Date,
  },
  detectionMethod: {
    type: String,
    enum: ['rule_based', 'pattern_matching', 'nlp', 'manual'],
    default: 'rule_based',
  },
  detectionConfidence: {
    type: Number,
    min: 0,
    max: 1,
    default: 1,
  },
  recommendedAction: {
    type: String,
    required: true,
  },
  resolved: {
    type: Boolean,
    default: false,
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
violationSchema.index({ conversationId: 1, category: 1 });
violationSchema.index({ severity: 1, createdAt: -1 });
violationSchema.index({ category: 1, createdAt: -1 });

export const Violation = mongoose.model('Violation', violationSchema);
