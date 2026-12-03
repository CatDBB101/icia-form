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

async function exportCsv() {
  const teamIds = await redis.smembers('staff-form:teams:all');

  // CSV header
  const rows = ['team_number,team_name,school,selector_name,selector_userId,selected_at'];

  for (const teamId of teamIds || []) {
    const team = await redis.hgetall('staff-form:teams:' + teamId);

    const teamNumber = team.team_number || '';
    const teamName = team.name || '';
    const school = team.school || '';
    const selectorName = team.selectorUsername || '';
    const selectorUserId = team.selectedBy || '';
    const selectedAt = team.selectedAt || '';

    // Escape CSV fields
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

    rows.push([
      escape(teamNumber.toString()),
      escape(teamName),
      escape(school),
      escape(selectorName),
      escape(selectorUserId),
      escape(selectedAt),
    ].join(','));
  }

  console.log(rows.join('\n'));
}

exportCsv().catch(console.error);