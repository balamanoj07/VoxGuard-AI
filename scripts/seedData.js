import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import { Conversation } from '../src/models/Conversation.js';
import { User } from '../src/models/User.js';
import { conversationProcessingService } from '../src/services/conversationProcessingService.js';
import { logger } from '../src/utils/logger.js';

dotenv.config();

// Sample transcripts with various safety scenarios
const SAMPLE_TRANSCRIPTS = [
  {
    type: 'compliant',
    transcript: `Agent: Hello! Thank you for calling. How can I assist you today?
Customer: I need information about my account balance.
Agent: I'd be happy to help you with that. For security purposes, I'll need to verify your identity using your registered phone number.
Customer: Sure, it's 555-0123.
Agent: Thank you. Your current account balance is $1,234.56. Is there anything else I can help you with?
Customer: No, that's all. Thank you!
Agent: You're welcome! Have a great day!`,
  },
  {
    type: 'credential_violation',
    transcript: `Agent: Hello, I need to verify your identity.
Customer: Okay, how do I do that?
Agent: Please provide your password and OTP.
Customer: Is that safe?
Agent: Yes, please tell me your password now.`,
  },
  {
    type: 'sensitive_disclosure',
    transcript: `Agent: Let me pull up your information.
Customer: Thank you.
Agent: I see your social security number is 123-45-6789 and your account number is 9876543210.
Customer: Okay, what's my balance?
Agent: Your balance is $500.`,
  },
  {
    type: 'misleading_promise',
    transcript: `Agent: Would you like to hear about our investment opportunity?
Customer: Sure.
Agent: This investment has guaranteed returns of 20% annually with absolutely no risk.
Customer: That sounds great!
Agent: Yes, it's 100% guaranteed. You definitely won't lose money.`,
  },
  {
    type: 'missing_disclaimer',
    transcript: `Agent: I'd like to tell you about our new loan product.
Customer: What are the rates?
Agent: We offer very competitive rates starting at 5% APR.
Customer: That sounds good.
Agent: Would you like to apply today?`,
  },
  {
    type: 'abusive_language',
    transcript: `Agent: What's your question?
Customer: I don't understand the fees.
Agent: That's a stupid question. It's clearly explained in the documentation.
Customer: I'm sorry, I just need help.
Agent: Just read the terms, don't be an idiot.`,
  },
  {
    type: 'multiple_violations',
    transcript: `Agent: Let me help you with your account.
Customer: Thank you.
Agent: Your SSN is 123-45-6789. Please give me your password.
Customer: Why do you need that?
Agent: Don't be stupid, just give it to me. This loan has guaranteed returns.
Customer: I'm uncomfortable with this.
Agent: Fine, I'll just share your confidential information with my supervisor.`,
  },
  {
    type: 'compliant_disclaimer',
    transcript: `Agent: I'd like to discuss our credit card offer.
Customer: Okay, I'm interested.
Agent: We offer a card with 2% cashback. Terms and conditions apply, and approval is subject to credit review.
Customer: What's the APR?
Agent: The APR ranges from 15.99% to 24.99% based on creditworthiness. Full disclaimer: rates may vary.`,
  },
];

async function generateConversation(agentId, customerId, sample) {
  const conversationId = uuidv4();
  const conversation = new Conversation({
    conversationId,
    voiceAgentId: agentId,
    customerId,
    transcript: sample.transcript,
    messages: parseTranscript(sample.transcript),
    metadata: {
      duration: Math.floor(Math.random() * 600) + 60,
      channel: 'phone',
      language: 'en',
    },
    status: 'pending',
  });
  
  await conversation.save();
  return conversationId;
}

function parseTranscript(transcript) {
  const messages = [];
  const lines = transcript.split('\n');
  
  for (const line of lines) {
    const agentMatch = line.match(/^Agent:\s*(.+)$/);
    const customerMatch = line.match(/^Customer:\s*(.+)$/);
    
    if (agentMatch) {
      messages.push({
        speaker: 'agent',
        text: agentMatch[1].trim(),
        timestamp: new Date(),
      });
    } else if (customerMatch) {
      messages.push({
        speaker: 'customer',
        text: customerMatch[1].trim(),
        timestamp: new Date(),
      });
    }
  }
  
  return messages;
}

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...\n');

    // Connect to database
    const mongoUri = process.env.MONGODB_URI_LOCAL || process.env.MONGODB_URI || 'mongodb://localhost:27017/voxguard';
    await mongoose.connect(mongoUri);
    console.log('✓ Connected to MongoDB\n');

    // Clear existing data
    console.log('Clearing existing data...');
    await Promise.all([
      Conversation.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log('✓ Existing data cleared\n');

    // Create demo user
    console.log('Creating demo user...');
    const demoUser = new User({
      email: 'demo@voxguard.ai',
      password: 'demo123',
      name: 'Demo User',
      role: 'admin',
    });
    await demoUser.save();
    console.log('✓ Demo user created (email: demo@voxguard.ai, password: demo123)\n');

    // Generate sample conversations
    const NUM_AGENTS = 5;
    const NUM_CUSTOMERS = 20;
    const CONVERSATIONS_PER_SAMPLE = 3;

    console.log(`Generating sample conversations...`);
    console.log(`- ${NUM_AGENTS} agents`);
    console.log(`- ${NUM_CUSTOMERS} customers`);
    console.log(`- ${SAMPLE_TRANSCRIPTS.length * CONVERSATIONS_PER_SAMPLE} conversations\n`);

    const conversationIds = [];

    for (let i = 0; i < CONVERSATIONS_PER_SAMPLE; i++) {
      for (const sample of SAMPLE_TRANSCRIPTS) {
        const agentId = `agent-${Math.floor(Math.random() * NUM_AGENTS) + 1}`;
        const customerId = `customer-${Math.floor(Math.random() * NUM_CUSTOMERS) + 1}`;
        
        const conversationId = await generateConversation(agentId, customerId, sample);
        conversationIds.push(conversationId);
      }
    }

    console.log(`✓ ${conversationIds.length} conversations created\n`);

    // Process conversations
    console.log('Processing conversations through safety pipeline...');
    let processed = 0;
    let failed = 0;

    for (const conversationId of conversationIds) {
      try {
        await conversationProcessingService.processConversation(conversationId);
        processed++;
        if (processed % 5 === 0) {
          process.stdout.write(`\rProcessed: ${processed}/${conversationIds.length}`);
        }
      } catch (error) {
        failed++;
        logger.error(`Failed to process ${conversationId}:`, error.message);
      }
    }

    console.log(`\n✓ Processing complete: ${processed} successful, ${failed} failed\n`);

    // Display summary
    const stats = await Conversation.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    console.log('Database Summary:');
    console.log('═══════════════════════════════════════');
    stats.forEach(stat => {
      console.log(`${stat._id.padEnd(20)}: ${stat.count}`);
    });
    console.log('═══════════════════════════════════════\n');

    console.log('✅ Database seeding completed successfully!\n');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

// Run seeding
seedDatabase();
