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

async function check() {
  // Get all teams and see who selected
  const teamIds = await redis.smembers('staff-form:teams:all');
  const selectedBy = new Set();
  for (const id of teamIds || []) {
    const team = await redis.hgetall('staff-form:teams:' + id);
    if (team.selectedBy) selectedBy.add(team.selectedBy);
  }

  console.log('Users who SELECTED teams:');
  for (const userId of selectedBy) {
    const user = await redis.hgetall('staff-form:user:id:' + userId);
    console.log('  -', user.firstName, user.lastName, '(userId:', userId + ')');
  }

  if (selectedBy.size === 0) {
    console.log('  (none yet)');
  }

  console.log('\n(Note: Cannot list ALL registered users - Upstash has no SCAN command. Only users who selected teams are shown above.)');
}

check().catch(console.error);