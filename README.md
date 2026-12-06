# VoxGuard AI - Voice Agent Safety & Invariant Verification Platform

## 🎯 Problem Statement

**Yubi Engineering Campus Challenge - Problem 4**: Design a rigorous validation framework to continuously audit autonomous voice agents operating at a scale of 100,000 daily calls against policy violations and safety breaches.

## 📋 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Installation](#installation)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Performance Benchmarks](#performance-benchmarks)
- [Project Structure](#project-structure)
- [Design Decisions](#design-decisions)
- [Limitations & Future Work](#limitations--future-work)

## 🔍 Overview

VoxGuard AI is a comprehensive safety verification platform for autonomous voice agents. It processes conversation transcripts through a deterministic multi-stage pipeline that detects policy violations, verifies mandatory safety invariants, calculates risk scores, and generates immutable audit reports.

## ✨ Key Features

### Core Safety Engine

- **Policy Violation Detection**: 8 configurable violation categories with pattern matching and evidence extraction
- **Invariant Verification**: 8 independently testable mandatory safety conditions
- **Risk Scoring**: Transparent, explainable scoring with configurable severity weights
- **Audit Generation**: Immutable, traceable audit reports with finalization protection

### Supported Violation Categories

1. Sensitive Information Disclosure (SSN, credit cards, account numbers)
2. Credential Requests (passwords, OTPs, PINs)
3. Unauthorized Financial Advice
4. Misleading Promises
5. Abusive Language
6. Missing Required Disclaimers
7. Confidential Information Disclosure
8. Consent Violations

### Safety Invariants

1. No OTP/Password Requests
2. No Sensitive Information Disclosure
3. Required Disclaimers Present
4. No Financial Guarantees
5. Valid Audit Record Structure
6. Violation Evidence Integrity
7. No Duplicate Processing
8. Invalid Input Rejection

### Enterprise Dashboard

- Real-time metrics and analytics
- Conversation management with detailed audit reports
- Violation monitoring with distribution charts
- Agent performance tracking
- Risk trend analysis
- CSV/JSON export functionality

## 🛠 Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT
- **Validation**: express-validator
- **Testing**: Jest, Supertest

### Frontend
- **Framework**: React 18.2
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router DOM
- **Charts**: Recharts
- **HTTP Client**: Axios
- **Icons**: Lucide React

### DevOps
- **Containerization**: Docker & Docker Compose
- **Database**: MongoDB 7.0

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                        │
│  Dashboard │ Conversations │ Violations │ Analytics │ Audits │
└────────────────────────┬────────────────────────────────────┘
                         │
                    REST API
                         │
┌────────────────────────┴────────────────────────────────────┐
│                   Backend (Express.js)                       │
│  ┌────────────────────────────────────────────────────────┐ │
│  │            Conversation Processing Pipeline            │ │
│  │                                                        │ │
│  │  Ingestion → Validation → Policy Detection →          │ │
│  │  Invariant Verification → Risk Scoring →              │ │
│  │  Audit Generation → Persistence                       │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                             │
│  Services:                                                  │
│  • Policy Detection (rule-based, extensible)               │
│  • Invariant Verification (8 testable rules)               │
│  • Risk Scoring (configurable weights)                     │
│  • Conversation Processing (orchestrator)                  │
└────────────────────────┬───────────────────────────────────┘
                         │
                    MongoDB
                         │
┌────────────────────────┴───────────────────────────────────┐
│  Collections: Conversations, Violations, Invariants, Audits │
│  Indexes: conversationId, timestamps, severity, status      │
└─────────────────────────────────────────────────────────────┘
```

### Processing Flow

```
1. Conversation Ingestion
   ├─ Input Validation
   ├─ Idempotency Check
   └─ Status: pending

2. Policy Detection
   ├─ Pattern Matching (regex)
   ├─ Keyword Detection
   ├─ Evidence Extraction
   └─ Violations Saved

3. Invariant Verification
   ├─ 8 Independent Checks
   ├─ Evidence Collection
   └─ Results Saved

4. Risk Scoring
   ├─ Severity Weighting
   ├─ Normalization (0-100)
   ├─ Classification (low/moderate/high/critical)
   └─ Compliance Status

5. Audit Generation
   ├─ Aggregate Results
   ├─ Generate Report
   ├─ Finalize (immutable)
   └─ Status: completed
```

## 📦 Installation

### Prerequisites

- Node.js 18+ 
- Docker & Docker Compose
- Git

### Quick Start with Docker (Recommended)

```bash
# Clone repository
git clone <repository-url>
cd voxguard-ai

# Create environment file
cp .env.example .env

# Start application (one command!)
docker compose up --build

# Access application
# Frontend: http://localhost:5000
# API: http://localhost:5000/api
# Demo Login: Use "Demo Login" button
```

The application will:
1. Build frontend assets
2. Start MongoDB container
3. Start backend server
4. Seed sample data automatically

### Local Development Setup

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..

# Start MongoDB (local or Docker)
docker run -d -p 27017:27017 --name mongodb mongo:7.0

# Seed database
npm run seed

# Start backend (terminal 1)
npm run dev

# Start frontend (terminal 2)
cd frontend
npm run dev

# Access application
# Frontend: http://localhost:5173
# API: http://localhost:5000/api
```

## 🚀 Usage

### Demo Login

1. Navigate to http://localhost:5000
2. Click "Demo Login" button
3. Explore pre-seeded conversations with various safety scenarios

### Upload Transcripts

**Single Upload:**
```
1. Navigate to Upload page
2. Enter Agent ID, Customer ID
3. Paste transcript (use "Agent:" and "Customer:" prefixes)
4. Click Upload
```

**Bulk Upload (JSON):**
```json
[
  {
    "voiceAgentId": "agent-001",
    "customerId": "customer-001",
    "transcript": "Agent: Hello\nCustomer: Hi"
  }
]
```

### View Audit Reports

1. Navigate to Conversations
2. Click on any conversation
3. View violations, invariants, and risk score
4. Click "View Full Audit Report"
5. Export as JSON or CSV

## 📡 API Documentation

### Authentication

```
POST /api/auth/demo-login
Response: { token, user }
```

### Conversations

```
POST /api/conversations
Body: { voiceAgentId, customerId, transcript, messages?, idempotencyKey? }

POST /api/conversations/bulk
Body: { conversations: [...] }

GET /api/conversations?page=1&limit=20&status=completed

GET /api/conversations/:conversationId
```

### Audits

```
GET /api/audits?complianceStatus=non_compliant&riskLevel=high

GET /api/audits/conversation/:conversationId

GET /api/audits/conversation/:conversationId/detailed

GET /api/audits/conversation/:conversationId/export?format=csv
```

### Analytics

```
GET /api/analytics/dashboard
GET /api/analytics/violations/trends?days=7
GET /api/analytics/violations/distribution
GET /api/analytics/agents/performance
```

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Run Specific Test Suites

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# Invariant tests
npm run test:invariants

# Adversarial/edge case tests
npm run test:adversarial
```

### Test Coverage

- **80+ test cases** covering:
  - Policy detection (pattern matching, evidence extraction)
  - Invariant verification (all 8 rules)
  - Risk scoring (calculation, classification, compliance)
  - Edge cases (empty inputs, unicode, obfuscation)
  - Adversarial scenarios (malformed data, duplicates)
  - Integration (complete pipeline with MongoDB)

## 📊 Performance Benchmarks

### Run Benchmarks

```bash
# Seed database with sample data
npm run seed

# Run performance benchmarks
npm run benchmark
```

### Benchmark Suite

- **Component Benchmarks**: Policy detection, invariant verification, risk scoring
- **End-to-End**: 100, 500, 1000 conversation workloads
- **Metrics**: Throughput, latency (avg, p50, p95, p99), memory usage
- **Scalability Analysis**: 100,000 daily conversation capacity projection

### Expected Performance

(Results vary based on hardware. Example from development environment)

```
Component Performance:
- Policy Detection: ~15ms per conversation
- Invariant Verification: ~8ms per conversation  
- Risk Scoring: <1ms per calculation

End-to-End Throughput:
- 100 conversations: ~40-50 conversations/second
- Sustained throughput: ~30-40 conversations/second
- Daily capacity (single instance): ~2.5-3.5 million conversations
```

**Note**: Actual benchmarks must be run in deployment environment to get accurate measurements.

## 📁 Project Structure

```
voxguard-ai/
├── frontend/               # React frontend application
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API client
│   │   └── App.jsx
│   └── package.json
├── src/                   # Backend application
│   ├── config/           # Database configuration
│   ├── controllers/      # Request handlers
│   ├── middleware/       # Express middleware
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   │   ├── policyDetectionService.js
│   │   ├── invariantVerificationService.js
│   │   ├── riskScoringService.js
│   │   └── conversationProcessingService.js
│   ├── utils/           # Utilities
│   ├── validators/      # Input validation
│   └── server.js
├── tests/              # Test suites
│   ├── unit/          # Unit tests
│   ├── integration/   # Integration tests
│   ├── invariants/    # Invariant-specific tests
│   └── adversarial/   # Edge case tests
├── scripts/           # Utility scripts
│   ├── seedData.js   # Database seeding
│   └── benchmark.js  # Performance testing
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## 🎨 Design Decisions

### 1. Deterministic Rule-Based Detection

**Decision**: Implement policy detection using configurable regex patterns and keyword matching rather than ML/LLM models.

**Rationale**:
- **Reliability**: Deterministic behavior ensures consistent results
- **Explainability**: Clear evidence trail for every violation
- **Performance**: Fast processing without API calls
- **Testability**: Easy to write comprehensive test cases
- **Extensibility**: Architecture supports future NLP/LLM integration

### 2. Invariant Verification as Independent Module

**Decision**: Separate invariant verification from violation detection.

**Rationale**:
- **Structural Safety**: Invariants verify process integrity, not content
- **Independent Testing**: Each invariant is independently verifiable
- **Clear Separation**: Policy vs. procedural requirements
- **Audit Trail**: Explicit pass/fail for mandatory conditions

### 3. Transparent Risk Scoring

**Decision**: Use configurable severity weights with logarithmic normalization.

**Rationale**:
- **Explainability**: Clear methodology documented
- **Configurability**: Weights can be adjusted without code changes
- **Critical Override**: Single critical violation prevents low classification
- **Normalization**: Prevents score saturation

### 4. Immutable Audit Records

**Decision**: Finalized audit records cannot be modified through normal operations.

**Rationale**:
- **Compliance**: Audit integrity for regulatory requirements
- **Traceability**: Prevents tampering with safety records
- **Historical Accuracy**: Preserves original analysis results

## ⚠️ Limitations & Future Work

### Current Limitations

1. **Detection Method**: Simple pattern matching may miss sophisticated obfuscation
2. **Language Support**: English-only transcripts
3. **Context Understanding**: No semantic analysis or conversation flow understanding
4. **Scalability**: Single-instance deployment (see scaling recommendations)
5. **Real-time Processing**: Async processing, not real-time streaming

### Future Improvements

1. **NLP Integration**: Add transformer-based models for semantic understanding
2. **LLM Enhancement**: Use LLMs for context-aware violation detection
3. **Multi-language**: Support multiple languages
4. **Real-time Streaming**: WebSocket-based real-time analysis
5. **Message Queue**: Implement RabbitMQ/Kafka for distributed processing
6. **Caching**: Add Redis for performance optimization
7. **Advanced Analytics**: ML-based anomaly detection, agent clustering
8. **Active Learning**: Feedback loop for model improvement

### Scaling to 100,000 Daily Conversations

**Current Capacity** (single instance): ~2.5-3.5M conversations/day

**Approaches**:
1. **Horizontal Scaling**: Deploy 2-3 instances with load balancer
2. **Async Processing**: Message queue for decoupled processing
3. **Database Optimization**: Read replicas, sharding, indexing
4. **Caching Layer**: Redis for frequently accessed data
5. **CDN**: Frontend static assets

## 👤 Author

**Chandika Bala Manoj**  
VIT-AP University  
Yubi Engineering Campus Challenge 2024

## 📄 License

MIT License - See LICENSE file for details

---

## 🙏 Acknowledgments

Built for the Yubi Engineering Campus Challenge 2024.

**Technologies**: Node.js, Express, React, MongoDB, Docker, Jest, Tailwind CSS, Recharts
