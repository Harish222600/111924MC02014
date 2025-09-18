const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Helper function to write structured JSON logs
function writeLog(level, logEntry) {
  const logLine = JSON.stringify(logEntry) + '\n';
  
  // Write to stdout/stderr
  if (level === 'error') {
    process.stderr.write(logLine);
  } else {
    process.stdout.write(logLine);
  }
  
  // Also write to file (optional - for production logging)
  const logFile = path.join(logsDir, `${new Date().toISOString().split('T')[0]}.log`);
  fs.appendFileSync(logFile, logLine, { flag: 'a' });
}

function loggingMiddleware(req, res, next) {
  const start = Date.now();
  const requestId = uuidv4();
  req.requestId = requestId;

  // Attach logger to req
  req.logger = {
    info: (message, meta = {}) => {
      const logEntry = {
        level: 'info',
        timestamp: new Date().toISOString(),
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        latency_ms: Date.now() - start,
        clientIp: req.ip || req.connection.remoteAddress || 'unknown',
        userAgent: req.get('User-Agent') || 'unknown',
        referrer: req.get('Referrer') || null,
        message,
        ...meta,
      };
      writeLog('info', logEntry);
    },
    
    warn: (message, meta = {}) => {
      const logEntry = {
        level: 'warn',
        timestamp: new Date().toISOString(),
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        latency_ms: Date.now() - start,
        clientIp: req.ip || req.connection.remoteAddress || 'unknown',
        userAgent: req.get('User-Agent') || 'unknown',
        referrer: req.get('Referrer') || null,
        message,
        ...meta,
      };
      writeLog('warn', logEntry);
    },
    
    error: (message, meta = {}) => {
      const logEntry = {
        level: 'error',
        timestamp: new Date().toISOString(),
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        latency_ms: Date.now() - start,
        clientIp: req.ip || req.connection.remoteAddress || 'unknown',
        userAgent: req.get('User-Agent') || 'unknown',
        referrer: req.get('Referrer') || null,
        message,
        ...meta,
      };
      writeLog('error', logEntry);
    },
  };

  // Set X-Request-Id header for tracing
  res.setHeader('X-Request-Id', requestId);

  // Log request completion when response finishes
  res.on('finish', () => {
    req.logger.info('Request completed', {
      finalStatusCode: res.statusCode,
      responseSize: res.get('Content-Length') || 0,
    });
  });

  // Log request start
  req.logger.info('Request started', {
    requestBody: req.body ? JSON.stringify(req.body) : null,
  });

  next();
}

module.exports = loggingMiddleware;
