import type Redis from "ioredis";

export interface CacheStore {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T, expiration: number): Promise<void>;
  delete(key: string): Promise<void>;
}

export class RedisCache implements CacheStore {
  constructor(private client: Redis) {}

  async get<T>(key: string): Promise<T | undefined> {
    const value = await this.client.get(key);
    return value ? JSON.parse(value) : undefined;
  }

  async set<T>(key: string, value: T, expiration: number): Promise<void> {
    await this.client.set(key, JSON.stringify(value), "EX", expiration);
  }

  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }
}
