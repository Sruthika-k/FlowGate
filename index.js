require('dotenv').config();
const express = require('express');
const Redis = require('ioredis');
const fixedWindow = require('./src/middleware/fixedWindow');

const app = express();
const PORT = process.env.PORT || 3000;
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

const redis = new Redis(REDIS_URL);

redis.on('connect', () => {
  console.log('Redis connected');
});

redis.on('error', (err) => {
  console.error('Redis connection error:', err);
});

app.get('/health', async (req, res) => {
  try {
    await redis.ping();
    res.json({ status: 'ok', redis: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', redis: 'disconnected' });
  }
});

const rateLimiter = fixedWindow({
  maxRequests: 10,
  windowMs: 60000,
  redis
});

app.get('/api/hello', rateLimiter, (req, res) => {
  res.json({ message: 'Hello from FlowGate!' });
});

app.get('/api/data', rateLimiter, (req, res) => {
  res.json({ data: 'Some dummy data from FlowGate' });
});

const server = app.listen(PORT, () => {
  console.log(`FlowGate running on port ${PORT}`);
});

module.exports = { app, server, redis };
