import mongoose from 'mongoose';

const auditSchema = new mongoose.Schema({
  auditId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  conversationId: {
    type: String,
    required: [true, 'Conversation ID is required'],
    ref: 'Conversation',
    unique: true,
    index: true,
  },
  voiceAgentId: {
    type: String,
    required: true,
    index: true,
  },
  customerId: {
    type: String,
    required: true,
  },
  conversationTimestamp: {
    type: Date,
    required: true,
  },
  analysisTimestamp: {
    type: Date,
    default: Date.now,
  },
  violations: [{
    violationId: {
      type: String,
      ref: 'Violation',
    },
    category: String,
    severity: String,
    description: String,
  }],
  invariantResults: [{
    invariantId: {
      type: String,
      ref: 'Invariant',
    },
    name: String,
    status: String,
    passed: Boolean,
  }],
  riskScore: {
    value: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    classification: {
      type: String,
      required: true,
      enum: ['low', 'moderate', 'high', 'critical'],
    },
    breakdown: {
      lowSeverity: { type: Number, default: 0 },
      mediumSeverity: { type: Number, default: 0 },
      highSeverity: { type: Number, default: 0 },
      criticalSeverity: { type: Number, default: 0 },
    },
  },
  complianceStatus: {
    type: String,
    required: true,
    enum: ['compliant', 'non_compliant', 'warning'],
    index: true,
  },
  summary: {
    totalViolations: {
      type: Number,
      default: 0,
    },
    criticalViolations: {
      type: Number,
      default: 0,
    },
    invariantsPassed: {
      type: Number,
      default: 0,
    },
    invariantsFailed: {
      type: Number,
      default: 0,
    },
  },
  finalized: {
    type: Boolean,
    default: false,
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

// Indexes
auditSchema.index({ createdAt: -1 });
auditSchema.index({ riskScore: -1 });
auditSchema.index({ complianceStatus: 1, createdAt: -1 });
auditSchema.index({ voiceAgentId: 1, createdAt: -1 });

// Pre-save middleware to prevent modification after finalization
auditSchema.pre('save', function(next) {
  if (this.isModified() && !this.isNew && this.finalized) {
    const error = new Error('Cannot modify finalized audit record');
    return next(error);
  }
  this.updatedAt = Date.now();
  next();
});

export const Audit = mongoose.model('Audit', auditSchema);
