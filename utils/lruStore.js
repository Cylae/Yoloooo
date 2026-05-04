const { LRUCache } = require('lru-cache');

// Memory-bounded Rate Limit Store via LRU Cache
// Prevents OOM by naturally evicting oldest tracked IPs when hitting the cap.
class LRUStore {
    constructor(options) {
        this.windowMs = options.windowMs;
        this.cache = new LRUCache({ max: options.maxKeys || 10000, ttl: options.windowMs });
    }

    async increment(key) {
        const hits = (this.cache.get(key) || 0) + 1;
        this.cache.set(key, hits);
        return { totalHits: hits, resetTime: new Date(Date.now() + this.windowMs) };
    }

    async decrement(key) {
        const hits = this.cache.get(key) || 0;
        if (hits > 0) this.cache.set(key, hits - 1);
    }

    async resetKey(key) {
        this.cache.delete(key);
    }
}

module.exports = LRUStore;
