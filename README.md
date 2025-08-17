# TaskFlow API - Senior Backend Engineer Coding Challenge

## Introduction

Welcome to the TaskFlow API coding challenge! This project is designed to evaluate the skills of experienced backend engineers in identifying and solving complex architectural problems using our technology stack.

The TaskFlow API is a task management system with significant scalability, performance, and security challenges that need to be addressed. The codebase contains intentional anti-patterns and inefficiencies that require thoughtful refactoring and architectural improvements.

## Tech Stack

- **Language**: TypeScript
- **Framework**: NestJS
- **ORM**: TypeORM with PostgreSQL
- **Queue System**: BullMQ with Redis
- **API Style**: REST with JSON
- **Package Manager**: Bun
- **Testing**: Bun test

## Getting Started

### Prerequisites

- Node.js (v16+)
- Bun (latest version)
- PostgreSQL
- Redis

### Setup Instructions

1. Clone this repository
2. Install dependencies:
   ```bash
   bun install
   ```
3. Configure environment variables by copying `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   # Update the .env file with your database and Redis connection details
   ```
4. Database Setup:
   
   Ensure your PostgreSQL database is running, then create a database:
   ```bash
   # Using psql
   psql -U postgres
   CREATE DATABASE taskflow;
   \q
   
   # Or using createdb
   createdb -U postgres taskflow
   ```
   
   Build the TypeScript files to ensure the migrations can be run:
   ```bash
   bun run build
   ```

5. Run database migrations:
   ```bash
   # Option 1: Standard migration (if "No migrations are pending" but tables aren't created)
   bun run migration:run
   
   # Option 2: Force table creation with our custom script
   bun run migration:custom
   ```
   
   Our custom migration script will:
   - Try to run formal migrations first
   - If no migrations are executed, it will directly create the necessary tables
   - It provides detailed logging to help troubleshoot database setup issues

6. Seed the database with initial data:
   ```bash
   bun run seed
   ```
   
7. Start the development server:
   ```bash
   bun run start:dev
   ```

### Troubleshooting Database Issues

If you continue to have issues with database connections:

1. Check that PostgreSQL is properly installed and running:
   ```bash
   # On Linux/Mac
   systemctl status postgresql
   # or
   pg_isready
   
   # On Windows
   sc query postgresql
   ```

2. Verify your database credentials by connecting manually:
   ```bash
   psql -h localhost -U postgres -d taskflow
   ```

3. If needed, manually create the schema from the migration files:
   - Look at the SQL in `src/database/migrations/`
   - Execute the SQL manually in your database

### Default Users

The seeded database includes two users:

1. Admin User:
   - Email: admin@example.com
   - Password: admin123
   - Role: admin

2. Regular User:
   - Email: user@example.com
   - Password: user123
   - Role: user

## Challenge Overview

This codebase contains a partially implemented task management API that suffers from various architectural, performance, and security issues. Your task is to analyze, refactor, and enhance the codebase to create a production-ready, scalable, and secure application.

## Analysis Core Problem Areas
### 1. Performance Issues

- N+1 queries: Multiple instances where related data is fetched in separate queries
- Inefficient pagination: Current implementation loads all data then filters in memory
- No caching: Frequent database hits for the same data
- Poor batch operations: Individual database operations instead of bulk operations

### 2. Architectural Weaknesses

- Direct repository access: Controllers directly using repositories violates separation of concerns
- No clear domain boundaries: Business logic scattered across controllers and repositories
- Lack of transactions: Critical operations not wrapped in transactions
- Tight coupling: Components have high interdependency making changes difficult

### 3. Security Vulnerabilities

- Basic authentication: Simple JWT implementation without refresh tokens
- Missing authorization: No proper role-based access control
- Data exposure: Error messages reveal sensitive system information
- No rate limiting: API endpoints vulnerable to brute force attacks

### 4. Reliability & Resilience Gaps

- Poor error handling: Many uncaught exceptions and inconsistent error responses
- No retry logic: Failed operations don't attempt recovery
- In-memory state: Caching and queues not distributed-ready
- No observability: Missing logging and monitoring

## Proposed Solutions
### 1. Performance Optimization

- Database Access:
   - Implement DataLoader pattern to batch and cache database requests
   - Add proper eager loading with TypeORM relations
   - Create optimized queries with proper joins
   - Add database indexes for frequently queried fields

- Pagination:
   - Implement server-side pagination with cursor-based approach
   - Add query builder for complex filtering

- Caching:
   - Add Redis caching layer for frequently accessed data
   - Implement cache invalidation strategies
   - Add request-level memoization

- Batch Operations:
   - Implement bulk insert/update operations
   - Add queue-based processing for large batches

### 2. Architectural Improvements

- Layered Architecture:
   - Presentation Layer (Controllers)
   - Application Layer (Services)
   - Domain Layer (Entities, Domain Services)
   - Infrastructure Layer (Repositories, External Services)
- Key Changes:
   - Introduce DTOs for all API contracts
   - Move business logic to domain services
   - Implement Unit of Work pattern for transactions
   - Add CQRS pattern for complex operations
- Dependency Injection:
   - Properly structure modules with clear boundaries
   - Use interfaces for external dependencies

### 3. Security Enhancements

- Authentication:
   - Implement JWT with refresh tokens
   - Add token rotation and revocation
   - Secure cookie storage for web clients

- Authorization:
   - Add role-based access control (RBAC)
   - Implement resource ownership checks
   - Add permission decorators for endpoints

- Input Validation:
   - Add comprehensive DTO validation
   - Sanitize all user input
   - Implement parameterized queries

- Rate Limiting:
   - Add sliding window rate limiting
   - Implement Redis-backed solution
   - Different limits for authenticated vs anonymous
### 4. Resilience & Observability

- Error Handling:
   - Global exception filter with proper mapping
   - Structured error responses
   - Circuit breakers for external services

- Logging:
   - Structured logging with correlation IDs
   - Proper log levels (debug, info, warn, error)
   - Sensitive data redaction

- Monitoring:
   - Health checks endpoint
   - Prometheus metrics integration
   - Distributed tracing

- Testing Strategy:
   - Unit tests for all domain logic
   - Integration tests for API endpoints
   - E2E tests for critical flows
   - Load testing for performance validation

## API Endpoints

The API should expose the following endpoints:

### Authentication
- `POST /auth/login` - Authenticate a user
- `POST /auth/register` - Register a new user

### Tasks
- `GET /tasks` - List tasks with filtering and pagination
- `GET /tasks/:id` - Get task details
- `POST /tasks` - Create a task
- `PATCH /tasks/:id` - Update a task
- `DELETE /tasks/:id` - Delete a task
- `POST /tasks/batch` - Batch operations on tasks

Good luck! This challenge is designed to test the skills of experienced engineers in creating scalable, maintainable, and secure systems.