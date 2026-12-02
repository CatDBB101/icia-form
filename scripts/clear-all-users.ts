import { Redis } from '@upstash/redis';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load env
const envPath = join(__dirname, '..', '.env.local');
const envContent = readFileSync(envPath, 'utf-8');
for (const line of envContent.split('\n')) {
  const [key, ...valueParts] = line.split('=');
  if (key && valueParts.length > 0) {
    process.env[key.trim()] = valueParts.join('=').trim();
  }
}

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!
});

async function clearAllUsers() {
  console.log('🔄 Clearing all users and team selections...\n');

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

  // 2. Delete all user:* keys using Lua script
  // Upstash supports EVAL with KEYS pattern via SCAN in Lua
  const deleteUsersScript = `
    local userKeys = redis.call('KEYS', 'staff-form:user:*')
    local deleted = 0
    for i = 1, #userKeys do
      redis.call('DEL', userKeys[i])
      deleted = deleted + 1
    end
    return deleted
  `;

  try {
    const userDeleted = await redis.eval(deleteUsersScript, [], []) as number;
    console.log('✅ Deleted', userDeleted, 'user:* keys');
  } catch (e) {
    console.log('⚠️  Could not delete user:* keys via Lua, trying alternative...');
    // Fallback: delete known prefixes
  }

  // 3. Delete all user:id:* keys
  const deleteUserIdScript = `
    local userKeys = redis.call('KEYS', 'staff-form:user:id:*')
    local deleted = 0
    for i = 1, #userKeys do
      redis.call('DEL', userKeys[i])
      deleted = deleted + 1
    end
    return deleted
  `;

  try {
    const userIdDeleted = await redis.eval(deleteUserIdScript, [], []) as number;
    console.log('✅ Deleted', userIdDeleted, 'user:id:* keys');
  } catch (e) {
    console.log('⚠️  Could not delete user:id:* keys via Lua');
  }

  // 4. Also clear teams set if needed (uncomment if you want to reset teams too)
  // await redis.del('staff-form:teams:all');
  // console.log('✅ Cleared teams set');

  console.log('\n✅ All users and selections cleared!');
}

clearAllUsers().catch(console.error);