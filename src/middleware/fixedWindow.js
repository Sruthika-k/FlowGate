function fixedWindow(config) {
  const { maxRequests, windowMs, redis } = config;

  if (!redis) {
    throw new Error('Redis client is required');
  }

  if (!maxRequests || !windowMs) {
    throw new Error('maxRequests and windowMs are required');
  }

  return async (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
    const key = `ratelimit:fixed:${ip}:${windowStart}`;

    try {
      const count = await redis.incr(key);

      if (count === 1) {
        await redis.expire(key, Math.ceil(windowMs / 1000));
      }

      if (count > maxRequests) {
        const ttl = await redis.ttl(key);
        const retryAfter = ttl > 0 ? ttl : Math.ceil(windowMs / 1000);
        return res.status(429).json({
          error: 'Too Many Requests',
          retryAfter
        });
      }

      res.setHeader('X-RateLimit-Remaining', maxRequests - count);
      next();
    } catch (err) {
      console.error('Rate limiting error:', err);
      next(err);
    }
  };
}

module.exports = fixedWindow;
