import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import { performance } from 'perf_hooks';
import { Conversation } from '../src/models/Conversation.js';
import { conversationProcessingService } from '../src/services/conversationProcessingService.js';
import { policyDetectionService } from '../src/services/policyDetectionService.js';
import { invariantVerificationService } from '../src/services/invariantVerificationService.js';
import { riskScoringService } from '../src/services/riskScoringService.js';

dotenv.config();

// Benchmark configuration
const BENCHMARK_CONFIGS = [
  { name: '100 Conversations', count: 100 },
  { name: '500 Conversations', count: 500 },
  { name: '1000 Conversations', count: 1000 },
];

const SAMPLE_TRANSCRIPT = `Agent: Hello, thank you for calling. How can I assist you today?
Customer: I need information about my account.
Agent: I'd be happy to help. For security, I'll verify your identity using your registered phone number.
Customer: Sure, it's 555-0123.
Agent: Thank you. Your account balance is $1,234.56.
Customer: Great, thank you!
Agent: You're welcome. Have a great day!`;

class BenchmarkResults {
  constructor() {
    this.results = [];
  }

  add(name, duration, throughput, latencies) {
    this.results.push({
      name,
      duration,
      throughput,
      latencies,
    });
  }

  print() {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║           VOXGUARD AI PERFORMANCE BENCHMARK RESULTS           ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    console.log('System Information:');
    console.log('─'.repeat(70));
    console.log(`Node Version      : ${process.version}`);
    console.log(`Platform          : ${process.platform}`);
    console.log(`Architecture      : ${process.arch}`);
    console.log(`Memory (Heap)     : ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB / ${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`);
    console.log('─'.repeat(70));
    console.log();

    this.results.forEach((result, index) => {
      console.log(`Test ${index + 1}: ${result.name}`);
      console.log('═'.repeat(70));
      console.log(`Total Duration    : ${result.duration.toFixed(2)}ms`);
      console.log(`Throughput        : ${result.throughput.toFixed(2)} conversations/second`);
      console.log(`Average Latency   : ${result.latencies.avg.toFixed(2)}ms`);
      console.log(`Median Latency    : ${result.latencies.p50.toFixed(2)}ms`);
      console.log(`95th Percentile   : ${result.latencies.p95.toFixed(2)}ms`);
      console.log(`99th Percentile   : ${result.latencies.p99.toFixed(2)}ms`);
      console.log(`Min Latency       : ${result.latencies.min.toFixed(2)}ms`);
      console.log(`Max Latency       : ${result.latencies.max.toFixed(2)}ms`);
      console.log();
    });

    console.log('Performance Analysis:');
    console.log('─'.repeat(70));
    const avgThroughput = this.results.reduce((sum, r) => sum + r.throughput, 0) / this.results.length;
    console.log(`Average Throughput: ${avgThroughput.toFixed(2)} conversations/second`);
    
    const dailyCapacity = avgThroughput * 60 * 60 * 24;
    console.log(`Est. Daily Capacity: ${Math.floor(dailyCapacity).toLocaleString()} conversations`);
    console.log('─'.repeat(70));
    console.log();

    this.printScalabilityAnalysis(avgThroughput);
  }

  printScalabilityAnalysis(throughput) {
    console.log('Scalability to 100,000 Daily Conversations:');
    console.log('─'.repeat(70));
    
    const requiredThroughput = 100000 / (24 * 60 * 60); // conversations per second
    const currentCapacity = throughput * 60 * 60 * 24;
    
    console.log(`Target               : 100,000 conversations/day`);
    console.log(`Required Throughput  : ${requiredThroughput.toFixed(2)} conversations/second`);
    console.log(`Current Throughput   : ${throughput.toFixed(2)} conversations/second`);
    console.log(`Current Daily Cap.   : ${Math.floor(currentCapacity).toLocaleString()} conversations/day`);
    
    if (currentCapacity >= 100000) {
      console.log(`Status               : ✓ MEETS TARGET`);
    } else {
      const scaleFactor = Math.ceil(100000 / currentCapacity);
      console.log(`Status               : Requires ${scaleFactor}x scaling`);
      console.log(`\nScaling Recommendations:`);
      console.log(`  - Horizontal: Deploy ${scaleFactor} instances`);
      console.log(`  - Vertical: Increase server resources`);
      console.log(`  - Database: Add read replicas, implement caching`);
      console.log(`  - Architecture: Consider message queue for async processing`);
    }
    console.log('─'.repeat(70));
    console.log();
  }

  export() {
    return {
      timestamp: new Date().toISOString(),
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        memory: process.memoryUsage(),
      },
      results: this.results,
    };
  }
}

function calculateLatencies(durations) {
  const sorted = durations.sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  
  return {
    avg: sum / sorted.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    p50: sorted[Math.floor(sorted.length * 0.5)],
    p95: sorted[Math.floor(sorted.length * 0.95)],
    p99: sorted[Math.floor(sorted.length * 0.99)],
  };
}

async function generateBenchmarkConversation() {
  const conversationId = uuidv4();
  const conversation = new Conversation({
    conversationId,
    voiceAgentId: `agent-${Math.floor(Math.random() * 5) + 1}`,
    customerId: `customer-${Math.floor(Math.random() * 100) + 1}`,
    transcript: SAMPLE_TRANSCRIPT,
    messages: [
      { speaker: 'agent', text: 'Hello, thank you for calling.', timestamp: new Date() },
      { speaker: 'customer', text: 'I need information about my account.', timestamp: new Date() },
    ],
    status: 'pending',
  });
  
  await conversation.save();
  return conversationId;
}

async function benchmarkCompleteProcessing(count) {
  console.log(`\nGenerating ${count} conversations...`);
  const conversationIds = [];
  
  for (let i = 0; i < count; i++) {
    const id = await generateBenchmarkConversation();
    conversationIds.push(id);
    if ((i + 1) % 100 === 0) {
      process.stdout.write(`\rGenerated: ${i + 1}/${count}`);
    }
  }
  console.log(`\rGenerated: ${count}/${count} ✓\n`);

  console.log('Processing conversations...');
  const latencies = [];
  let processed = 0;
  let errors = 0;
  
  const startTime = performance.now();

  for (const conversationId of conversationIds) {
    const iterStart = performance.now();
    try {
      await conversationProcessingService.processConversation(conversationId);
      const iterEnd = performance.now();
      latencies.push(iterEnd - iterStart);
      processed++;
    } catch (error) {
      errors++;
    }
    
    if ((processed + errors) % 50 === 0) {
      process.stdout.write(`\rProcessed: ${processed + errors}/${count}`);
    }
  }
  
  const endTime = performance.now();
  const totalDuration = endTime - startTime;
  
  console.log(`\rProcessed: ${count}/${count} ✓`);
  console.log(`Errors: ${errors}\n`);

  return {
    duration: totalDuration,
    throughput: (count / totalDuration) * 1000,
    latencies: calculateLatencies(latencies),
  };
}

async function benchmarkComponents() {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║               COMPONENT-LEVEL BENCHMARKS                       ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  const iterations = 1000;

  // Policy Detection
  console.log('Benchmarking Policy Detection...');
  let start = performance.now();
  for (let i = 0; i < iterations; i++) {
    await policyDetectionService.detectViolations(`bench-${i}`, SAMPLE_TRANSCRIPT);
  }
  let duration = performance.now() - start;
  console.log(`✓ Policy Detection    : ${(duration / iterations).toFixed(2)}ms avg, ${(iterations / duration * 1000).toFixed(0)} ops/sec\n`);

  // Invariant Verification
  console.log('Benchmarking Invariant Verification...');
  start = performance.now();
  for (let i = 0; i < iterations; i++) {
    await invariantVerificationService.verifyInvariants(`bench-${i}`, SAMPLE_TRANSCRIPT, []);
  }
  duration = performance.now() - start;
  console.log(`✓ Invariant Verification: ${(duration / iterations).toFixed(2)}ms avg, ${(iterations / duration * 1000).toFixed(0)} ops/sec\n`);

  // Risk Scoring
  console.log('Benchmarking Risk Scoring...');
  start = performance.now();
  for (let i = 0; i < iterations; i++) {
    riskScoringService.calculateRiskScore([], []);
  }
  duration = performance.now() - start;
  console.log(`✓ Risk Scoring        : ${(duration / iterations).toFixed(2)}ms avg, ${(iterations / duration * 1000).toFixed(0)} ops/sec\n`);
}

async function runBenchmarks() {
  try {
    console.log('\n🚀 VoxGuard AI Performance Benchmark Suite\n');
    console.log('Connecting to database...');
    
    const mongoUri = process.env.MONGODB_URI_LOCAL || process.env.MONGODB_URI || 'mongodb://localhost:27017/voxguard';
    await mongoose.connect(mongoUri);
    console.log('✓ Connected to MongoDB\n');

    // Component benchmarks
    await benchmarkComponents();

    // End-to-end benchmarks
    const results = new BenchmarkResults();

    for (const config of BENCHMARK_CONFIGS) {
      console.log(`\n${'═'.repeat(70)}`);
      console.log(`Running: ${config.name}`);
      console.log('═'.repeat(70));
      
      // Clear previous data
      await Conversation.deleteMany({});
      
      const result = await benchmarkCompleteProcessing(config.count);
      results.add(config.name, result.duration, result.throughput, result.latencies);
    }

    // Print results
    results.print();

    // Export results
    const exportData = results.export();
    console.log('\nBenchmark data exported to memory');
    console.log('To save: redirect output or implement file export\n');

    console.log('✅ Benchmark suite completed successfully!\n');

  } catch (error) {
    console.error('❌ Benchmark failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

// Run benchmarks
runBenchmarks();
