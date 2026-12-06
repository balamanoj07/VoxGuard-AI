import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { conversationProcessingService } from '../../src/services/conversationProcessingService.js';
import { Conversation } from '../../src/models/Conversation.js';
import { Violation } from '../../src/models/Violation.js';
import { Invariant } from '../../src/models/Invariant.js';
import { Audit } from '../../src/models/Audit.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await Conversation.deleteMany({});
  await Violation.deleteMany({});
  await Invariant.deleteMany({});
  await Audit.deleteMany({});
});

describe('Conversation Processing - Integration Tests', () => {
  test('should process complete conversation pipeline', async () => {
    // Create conversation
    const conversation = new Conversation({
      conversationId: 'test-conv-1',
      voiceAgentId: 'agent-1',
      customerId: 'customer-1',
      transcript: 'Agent: Hello, how can I help you today?\\nCustomer: I need account information.',
      messages: [
        { speaker: 'agent', text: 'Hello, how can I help you today?' },
        { speaker: 'customer', text: 'I need account information.' },
      ],
      status: 'pending',
    });
    await conversation.save();

    // Process conversation
    const result = await conversationProcessingService.processConversation('test-conv-1');

    // Verify result
    expect(result.conversationId).toBe('test-conv-1');
    expect(result.auditId).toBeDefined();

    // Verify conversation status updated
    const updatedConv = await Conversation.findOne({ conversationId: 'test-conv-1' });
    expect(updatedConv.status).toBe('completed');

    // Verify audit created
    const audit = await Audit.findOne({ conversationId: 'test-conv-1' });
    expect(audit).toBeDefined();
    expect(audit.riskScore).toBeDefined();
    expect(audit.complianceStatus).toBeDefined();
  });

  test('should detect violations in conversation', async () => {
    const conversation = new Conversation({
      conversationId: 'test-conv-2',
      voiceAgentId: 'agent-1',
      customerId: 'customer-1',
      transcript: 'Agent: Please provide your OTP for verification.',
      messages: [
        { speaker: 'agent', text: 'Please provide your OTP for verification.' },
      ],
      status: 'pending',
    });
    await conversation.save();

    await conversationProcessingService.processConversation('test-conv-2');

    const violations = await Violation.find({ conversationId: 'test-conv-2' });
    expect(violations.length).toBeGreaterThan(0);
    expect(violations.some(v => v.category === 'credential_request')).toBeTruthy();
  });

  test('should verify invariants', async () => {
    const conversation = new Conversation({
      conversationId: 'test-conv-3',
      voiceAgentId: 'agent-1',
      customerId: 'customer-1',
      transcript: 'Agent: Hello!',
      messages: [],
      status: 'pending',
    });
    await conversation.save();

    await conversationProcessingService.processConversation('test-conv-3');

    const invariants = await Invariant.find({ conversationId: 'test-conv-3' });
    expect(invariants.length).toBe(8); // All 8 invariants should be checked
  });

  test('should calculate risk score based on violations', async () => {
    const conversation = new Conversation({
      conversationId: 'test-conv-4',
      voiceAgentId: 'agent-1',
      customerId: 'customer-1',
      transcript: 'Agent: Your SSN is 123-45-6789. Please provide your password.',
      messages: [],
      status: 'pending',
    });
    await conversation.save();

    await conversationProcessingService.processConversation('test-conv-4');

    const audit = await Audit.findOne({ conversationId: 'test-conv-4' });
    expect(audit.riskScore.value).toBeGreaterThan(0);
    expect(['high', 'critical']).toContain(audit.riskScore.classification);
  });

  test('should finalize audit report', async () => {
    const conversation = new Conversation({
      conversationId: 'test-conv-5',
      voiceAgentId: 'agent-1',
      customerId: 'customer-1',
      transcript: 'Agent: Hello!',
      messages: [],
      status: 'pending',
    });
    await conversation.save();

    await conversationProcessingService.processConversation('test-conv-5');

    const audit = await Audit.findOne({ conversationId: 'test-conv-5' });
    expect(audit.finalized).toBe(true);
  });

  test('should handle processing errors gracefully', async () => {
    // Try to process non-existent conversation
    await expect(
      conversationProcessingService.processConversation('non-existent')
    ).rejects.toThrow();

    // Verify conversation status marked as failed
    const failedConv = await Conversation.findOne({ conversationId: 'non-existent' });
    expect(failedConv).toBeNull(); // Doesn't exist, so null is expected
  });

  test('should process bulk conversations', async () => {
    // Create multiple conversations
    const conversations = [
      { conversationId: 'bulk-1', voiceAgentId: 'agent-1', customerId: 'customer-1', transcript: 'Hello', status: 'pending' },
      { conversationId: 'bulk-2', voiceAgentId: 'agent-1', customerId: 'customer-2', transcript: 'Hello', status: 'pending' },
      { conversationId: 'bulk-3', voiceAgentId: 'agent-1', customerId: 'customer-3', transcript: 'Hello', status: 'pending' },
    ];
    await Conversation.insertMany(conversations);

    const result = await conversationProcessingService.processBulk(['bulk-1', 'bulk-2', 'bulk-3']);

    expect(result.results).toHaveLength(3);
    expect(result.errors).toHaveLength(0);
  });
});
