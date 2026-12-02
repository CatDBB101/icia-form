/**
 * Script to initialize teams in Upstash Redis
 * Run with: bun run scripts/init-teams.ts
 * Requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in .env.local
 */

import { Redis } from '@upstash/redis';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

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

const teamsPath = join(__dirname, '..', 'sample-teams.json');
const rawTeams = JSON.parse(readFileSync(teamsPath, 'utf-8'));

// Process teams to add all required fields
interface RawTeam {
  id: string;
  name: string;
  team_number?: number;
  school?: string;
  description?: string;
  member_count?: number;
  male_count?: number;
  female_count?: number;
  pending_confirmation_count?: number;
  capacity?: number;
  members?: Array<{ name: string; nickname: string; gender: 'male' | 'female' | 'pending' }>;
}

const teams = rawTeams.map((team: RawTeam) => {
  const members = team.members || [];
  const maleCount = team.male_count ?? members.filter((m) => m.gender === 'male').length;
  const femaleCount = team.female_count ?? members.filter((m) => m.gender === 'female').length;
  const pendingCount = team.pending_confirmation_count ?? members.filter((m) => m.gender === 'pending').length;

  return {
    ...team,
    maleCount,
    femaleCount,
    pendingCount,
    // Store members as JSON string for Redis
    members: JSON.stringify(members),
  };
});

const REDIS_KEY_PREFIX = 'staff-form:';
const TEAMS_SET_KEY = `${REDIS_KEY_PREFIX}teams:all`;
const TEAM_KEY = (teamId: string) => `${REDIS_KEY_PREFIX}teams:${teamId}`;

async function initializeTeams() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    console.error('Error: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set in .env.local');
    process.exit(1);
  }

  const redis = new Redis({ url, token });

  console.log(`Initializing ${teams.length} teams...`);

  try {
    const pipeline = redis.pipeline();

    for (const team of teams) {
      const maleCount = team.maleCount ?? 0;
      const femaleCount = team.femaleCount ?? 0;
      const pendingCount = team.pendingCount ?? 0;

      pipeline.hset(TEAM_KEY(team.id), {
        id: team.id,
        team_number: team.team_number?.toString() || '',
        name: team.name,
        school: team.school || '',
        member_count: team.member_count?.toString() || '0',
        maleCount: maleCount.toString(),
        femaleCount: femaleCount.toString(),
        pendingCount: pendingCount.toString(),
        members: team.members || '[]',
        capacity: team.capacity?.toString() || '1',
      });
      pipeline.sadd(TEAMS_SET_KEY, team.id);
    }

    await pipeline.exec();
    console.log(`✅ Successfully initialized ${teams.length} teams in Redis`);

    // Verify
    const teamIds = await redis.smembers(TEAMS_SET_KEY);
    console.log(`📋 Teams in Redis: ${teamIds?.length || 0}`);

    for (const teamId of teamIds || []) {
      const team = await redis.hgetall(TEAM_KEY(teamId as string)) as Record<string, string>;
      console.log(`  - ${team.name} (${team.id}) | No.${team.team_number} | ♂${team.maleCount} ♀${team.femaleCount} ⏳${team.pendingCount}`);
    }
  } catch (error) {
    console.error('❌ Failed to initialize teams:', error);
    process.exit(1);
  }
}

initializeTeams();