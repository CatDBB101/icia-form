/**
 * Script to create user accounts from the provided list
 * Run with: bun run scripts/create-users.ts
 * Requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in .env.local
 */

import { Redis } from '@upstash/redis';
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
const envPath = join(__dirname, '..', '.env.local');
try {
  const envContent = readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      process.env[key.trim()] = valueParts.join('=').trim();
    }
  }
} catch {
  console.warn('No .env.local file found, using process.env');
}

const users = [
  { username: "Eueakijakorn Suwanphiboon", password: "icia2026_Eueakijakorn" },
  { username: "Sarit Choeisai", password: "icia2026_Sarit" },
  { username: "Siwat Mukda", password: "icia2026_Siwat" },
  { username: "Narisorn Somprakob", password: "icia2026_Narisorn" },
  { username: "Thawiphop Koedhan", password: "icia2026_Thawiphop" },
  { username: "Suwijak Kitiwatcharacharoen", password: "icia2026_Suwijak" },
  { username: "Ariyasap Phokrasang", password: "icia2026_Ariyasap" },
  { username: "Yanawut Krawsaikom", password: "icia2026_Yanawut" },
  { username: "Bachcha Palale", password: "icia2026_Bachcha" },
  { username: "Chattawat Kittisringamphon", password: "icia2026_Chattawat" },
  { username: "Phopthorn Kumkaeo", password: "icia2026_Phopthorn" },
  { username: "Kanchanawat Khanabkaeo", password: "icia2026_Kanchanawat" },
  { username: "Isa Satdi", password: "icia2026_Isa" },
  { username: "Naphat Sakpradapakun", password: "icia2026_Naphat" },
  { username: "Kamjorndech Srisombat", password: "icia2026_Kamjorndech" },
  { username: "Wutthiphat Suwaranon", password: "icia2026_Wutthiphat" },
  { username: "Sarin Paksa", password: "icia2026_Sarin" },
  { username: "Sudarat Suanyim", password: "icia2026_Sudarat" },
  { username: "Chananthon Boonchom", password: "icia2026_Chananthon" },
  { username: "Wannakon Chongsa-nguan", password: "icia2026_Wannakon" },
  { username: "Saruda Suwanklom", password: "icia2026_Saruda" }
];

const REDIS_KEY_PREFIX = 'staff-form:';
const USER_KEY = (username: string) => `${REDIS_KEY_PREFIX}user:${username}`;
const USER_BY_ID_KEY = (userId: string) => `${REDIS_KEY_PREFIX}user:id:${userId}`;

async function createUsers() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    console.error('Error: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set in .env.local');
    process.exit(1);
  }

  const redis = new Redis({ url, token });

  console.log(`Creating ${users.length} user accounts...\n`);

  let created = 0;
  let skipped = 0;

  for (const user of users) {
    // Parse firstName and lastName from username
    const parts = user.username.trim().split(' ');
    const firstName = parts[0];
    const lastName = parts.slice(1).join(' ');
    const fullName = `${firstName} ${lastName}`;
    const userId = randomUUID();
    const now = new Date().toISOString();

    try {
      // Check if user already exists
      const existing = await redis.hgetall(USER_KEY(fullName));
      if (existing && Object.keys(existing).length > 0) {
        console.log(`⏭️  Skipped: ${fullName} (already exists)`);
        skipped++;
        continue;
      }

      // Create user account
      const passwordStr = String(user.password);

      await redis.hset(USER_KEY(fullName), {
        firstName,
        lastName,
        password: passwordStr,
        userId,
        createdAt: now,
      });

      // Also create reverse lookup by userId
      await redis.hset(USER_BY_ID_KEY(userId), {
        firstName,
        lastName,
        userId,
      });

      console.log(`✅ Created: ${fullName} (${userId})`);
      created++;
    } catch (error) {
      console.error(`❌ Failed to create ${fullName}:`, error);
    }
  }

  console.log(`\n📊 Summary: ${created} created, ${skipped} skipped`);
}

createUsers().catch(console.error);