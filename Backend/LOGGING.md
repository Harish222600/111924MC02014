# Logging Middleware Documentation

## Overview
This logging middleware provides structured JSON logging for all HTTP requests with comprehensive request tracking and tracing capabilities.

## Features

### ✅ Mandatory Requirements Met
- **req.logger object** with `.info()`, `.warn()`, `.error()` methods
- **Structured JSON logging** to stdout/stderr and files
- **X-Request-Id header** with UUID for request tracing
- **Per-request fields**: timestamp, requestId, method, path, statusCode, latency_ms, clientIp, userAgent, referrer
- **No console.log** in request handling code

### Additional Features
- **File logging** with daily rotation
- **Request start/end logging** for complete request lifecycle tracking
- **Error handling** with fallback values for missing fields
- **Structured metadata** support for additional context

## Usage

### Basic Setup
```javascript
const express = require('express');
const loggingMiddleware = require('./logger');

const app = express();
app.use(express.json());
app.use(loggingMiddleware);
```

### Using the Logger
```javascript
app.get('/api/users', (req, res) => {
  const logger = req.logger;
  
  // Info logging
  logger.info('Fetching users list');
  
  // Warning logging
  logger.warn('Rate limit approaching', { remaining: 5 });
  
  // Error logging
  logger.error('Database connection failed', { error: 'Connection timeout' });
  
  res.json({ users: [] });
});
```

## Log Format

### Standard Fields (Always Present)
```json
{
  "level": "info|warn|error",
  "timestamp": "2024-01-15T10:30:45.123Z",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "method": "GET|POST|PUT|DELETE",
  "path": "/api/users",
  "statusCode": 200,
  "latency_ms": 45,
  "clientIp": "192.168.1.100",
  "userAgent": "Mozilla/5.0...",
  "referrer": "https://example.com",
  "message": "User action description"
}
```

### Additional Metadata
```json
{
  "level": "info",
  "timestamp": "2024-01-15T10:30:45.123Z",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "method": "POST",
  "path": "/api/users",
  "statusCode": 201,
  "latency_ms": 120,
  "clientIp": "192.168.1.100",
  "userAgent": "Mozilla/5.0...",
  "referrer": null,
  "message": "User created successfully",
  "userId": 123,
  "email": "user@example.com"
}
```

## Log Output

### Console Output
- **Info/Warn**: Written to `stdout`
- **Error**: Written to `stderr`
- **Format**: One JSON object per line

### File Output
- **Location**: `Backend/logs/YYYY-MM-DD.log`
- **Rotation**: Daily (new file each day)
- **Format**: Same as console output

## Request Lifecycle

### 1. Request Start
```json
{
  "level": "info",
  "message": "Request started",
  "requestBody": "{\"name\":\"John\"}"
}
```

### 2. Application Logs
```json
{
  "level": "info",
  "message": "User validation passed",
  "userId": 123
}
```

### 3. Request End
```json
{
  "level": "info",
  "message": "Request completed",
  "finalStatusCode": 200,
  "responseSize": 1024
}
```

## Testing

Run the test server to verify logging functionality:

```bash
cd Backend
node test-logging.js
```

Then make requests to test endpoints:
- `GET http://localhost:3001/test`
- `POST http://localhost:3001/test`
- `GET http://localhost:3001/error`

## Best Practices

### 1. Use Appropriate Log Levels
- **info**: Normal operations, user actions
- **warn**: Potential issues, rate limiting, deprecated usage
- **error**: Actual errors, exceptions, failures

### 2. Include Relevant Context
```javascript
// Good
logger.info('User login successful', { 
  userId: user.id, 
  email: user.email,
  loginMethod: 'oauth' 
});

// Avoid
logger.info('Login successful');
```

### 3. Don't Log Sensitive Data
```javascript
// Good
logger.info('Password reset requested', { userId: user.id });

// Avoid
logger.info('Password reset requested', { 
  userId: user.id, 
  password: user.password 
});
```

### 4. Use Structured Metadata
```javascript
// Good - structured data
logger.error('Database query failed', {
  query: 'SELECT * FROM users',
  error: error.message,
  duration: queryTime
});

// Avoid - string concatenation
logger.error(`Database query failed: ${error.message}`);
```

## Troubleshooting

### Missing Request ID
- Ensure middleware is applied before route handlers
- Check that `req.logger` is available in route handlers

### No Log Files
- Verify `Backend/logs/` directory exists
- Check file permissions for log directory

### Performance Impact
- Logging is asynchronous and minimal overhead
- File writes are buffered by the OS
- Consider log level filtering in production
