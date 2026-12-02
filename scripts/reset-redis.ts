import { Redis } from '@upstash/redis';
import { readFileSync } from 'fs';
import { join } from 'path';

const envPath = join(__dirname, '..', '.env.local');
const envContent = readFileSync(envPath, 'utf-8');
for (const line of envContent.split('\n')) {
  const [key, ...valueParts] = line.split('=');
  if (key && valueParts.length > 0) {
    process.env[key.trim()] = valueParts.join('=').trim();
  }
}

const redis = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL!, token: process.env.UPSTASH_REDIS_REST_TOKEN! });

async function reset() {
  console.log('🔄 Resetting Redis...');

  // 1. Clear team selections (selectedBy, selectedAt, selectorUsername)
  const teamIds = await redis.smembers('staff-form:teams:all');
  if (teamIds && teamIds.length > 0) {
    const pipeline = redis.pipeline();
    for (const teamId of teamIds) {
      pipeline.hdel('staff-form:teams:' + teamId, 'selectedBy', 'selectedAt', 'selectorUsername');
    }
    await pipeline.exec();
    console.log('✅ Cleared team selections for', teamIds.length, 'teams');
  }

  // 2. Delete all user accounts (user:* and user:id:*)
  // Since we can't SCAN in Upstash, delete known test users (both old username format and new name format)
  const testUsers = [
    'kamjondet', 'test', 'admin', 'user1', 'user2',  // old format
    'สมชาย ใจดี', 'ทดสอบ ระบบ', 'ผู้ดูแล ระบบ'  // new format (Thai names)
  ];
  for (const username of testUsers) {
    await redis.del('staff-form:user:' + username);
  }
  console.log('✅ Deleted test user accounts');

  // 3. Also delete user:id:* keys (but we don't know userIds)
  // This is a limitation of Upstash REST API - no SCAN
  // User data will be orphaned but not accessible without username

  console.log('✅ Redis reset complete');
}

reset().catch(console.error);