/**
 * Upstash Redis client and team management functions
 * Server-side only - do not import in client components
 */

import { Redis } from '@upstash/redis';
import { randomUUID } from 'crypto';
import { Team, TeamWithStatus, UserInfo, UserRecord, AuthResponse } from '@/lib/types';

// Initialize Redis client
function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    console.warn('Upstash Redis credentials not configured');
    return null;
  }

  return new Redis({ url, token });
}

const REDIS_KEY_PREFIX = 'staff-form:';
const TEAMS_SET_KEY = `${REDIS_KEY_PREFIX}teams:all`;
const TEAM_KEY = (teamId: string) => `${REDIS_KEY_PREFIX}teams:${teamId}`;
const USER_KEY = (username: string) => `${REDIS_KEY_PREFIX}user:${username}`;
const USER_BY_ID_KEY = (userId: string) => `${REDIS_KEY_PREFIX}user:id:${userId}`;

/**
 * Lua script for atomic team claiming
 * Stores selector username instead of first/last/nickname
 */
const CLAIM_TEAM_SCRIPT = `
  local teamKey = KEYS[1]
  local userId = ARGV[1]
  local selectedAt = ARGV[2]
  local username = ARGV[3]

  local team = redis.call('HGETALL', teamKey)
  if #team == 0 then
    return {0, 'not_found'}
  end

  -- Check if already claimed
  for i = 1, #team, 2 do
    if team[i] == 'selectedBy' then
      return {0, 'already_claimed'}
    end
  end

  -- Claim the team with selector username
  redis.call('HSET', teamKey, 'selectedBy', userId, 'selectedAt', selectedAt, 'selectorUsername', username)
  return {1, 'success'}
`;

/**
 * Convert Redis hash to TeamWithStatus
 */
function hashToTeam(hash: Record<string, string>): TeamWithStatus {
  const selectedBy = hash.selectedBy;
  return {
    id: hash.id,
    name: hash.name,
    school: hash.school || undefined,
    description: hash.description || undefined,
    capacity: hash.capacity ? parseInt(hash.capacity, 10) : undefined,
    members: hash.members ? (typeof hash.members === 'string' ? JSON.parse(hash.members) : hash.members as any[]) : undefined,
    maleCount: hash.maleCount ? parseInt(hash.maleCount, 10) : undefined,
    femaleCount: hash.femaleCount ? parseInt(hash.femaleCount, 10) : undefined,
    pendingCount: hash.pendingCount ? parseInt(hash.pendingCount, 10) : undefined,
    selectedBy,
    selectedAt: hash.selectedAt,
    selectorUsername: hash.selectorUsername,
    isAvailable: !selectedBy,
  };
}

/**
 * Get all teams with their selection status
 */
export async function getAllTeams(): Promise<TeamWithStatus[]> {
  const redis = getRedisClient();
  if (!redis) {
    console.error('Redis client not available');
    return [];
  }

  try {
    const teamIds = await redis.smembers(TEAMS_SET_KEY);
    if (!teamIds || teamIds.length === 0) {
      return [];
    }

    const pipeline = redis.pipeline();
    for (const teamId of teamIds) {
      pipeline.hgetall(TEAM_KEY(teamId as string));
    }
    const results = await pipeline.exec();

    const teams: TeamWithStatus[] = [];
    for (const result of results || []) {
      // Upstash pipeline.exec() returns results directly as objects (not [err, data] tuples)
      if (result && typeof result === 'object' && Object.keys(result).length > 0) {
        teams.push(hashToTeam(result as Record<string, string>));
      }
    }

    return teams;
  } catch (error) {
    console.error('Failed to fetch teams:', error);
    return [];
  }
}

/**
 * Get a single team by ID
 */
export async function getTeam(teamId: string): Promise<TeamWithStatus | null> {
  const redis = getRedisClient();
  if (!redis) return null;

  try {
    const hash = await redis.hgetall(TEAM_KEY(teamId));
    if (!hash || Object.keys(hash).length === 0) {
      return null;
    }
    return hashToTeam(hash as Record<string, string>);
  } catch (error) {
    console.error(`Failed to fetch team ${teamId}:`, error);
    return null;
  }
}

/**
 * Authenticate user (check username/password)
 * Returns user info if valid, null otherwise
 */
export async function authenticateUser(firstName: string, lastName: string, password: string): Promise<AuthResponse> {
  const redis = getRedisClient();
  if (!redis) {
    return { success: false, message: 'Server configuration error' };
  }

  try {
    // Use firstName+lastName as the key
    const userKey = USER_KEY(`${firstName} ${lastName}`);
    const userData = await redis.hgetall(userKey);

    if (!userData || Object.keys(userData).length === 0) {
      return { success: false, message: 'ไม่พบผู้ใช้นี้ในระบบ' };
    }

    // Ensure both are strings for comparison (Redis may store numbers as numbers)
    const storedPassword = String(userData.password);
    const providedPassword = String(password);

    if (storedPassword !== providedPassword) {
      return { success: false, message: 'รหัสผ่านไม่ถูกต้อง' };
    }

    return {
      success: true,
      message: 'เข้าสู่ระบบสำเร็จ',
      user: {
        firstName: String(userData.firstName),
        lastName: String(userData.lastName),
        password: storedPassword,
        userId: String(userData.userId),
      },
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return { success: false, message: 'Internal server error' };
  }
}

/**
 * Register new user
 */
export async function registerUser(firstName: string, lastName: string, password: string): Promise<AuthResponse> {
  const redis = getRedisClient();
  if (!redis) {
    return { success: false, message: 'Server configuration error' };
  }

  try {
    const fullName = `${firstName} ${lastName}`;
    const userKey = USER_KEY(fullName);
    const existing = await redis.hgetall(userKey);

    if (existing && Object.keys(existing).length > 0) {
      return { success: false, message: 'ชื่อ-นามสกุลนี้ถูกใช้แล้ว' };
    }

    const userId = randomUUID();
    const now = new Date().toISOString();

    // Ensure password is stored as string (prevents number/string comparison issues)
    const passwordStr = String(password);

    await redis.hset(userKey, {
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

    return {
      success: true,
      message: 'สมัครสมาชิกสำเร็จ',
      user: { firstName, lastName, password, userId },
    };
  } catch (error) {
    console.error('Registration error:', error);
    return { success: false, message: 'Internal server error' };
  }
}

/**
 * Get user by userId
 */
export async function getUserById(userId: string): Promise<UserRecord | null> {
  const redis = getRedisClient();
  if (!redis) return null;

  try {
    const userKey = USER_BY_ID_KEY(userId);
    const userData = await redis.hgetall(userKey);

    if (!userData || Object.keys(userData).length === 0) {
      return null;
    }

    // Get full user data using firstName + lastName
    const fullUserKey = USER_KEY(`${userData.firstName} ${userData.lastName}`);
    const fullData = await redis.hgetall(fullUserKey);

    if (!fullData || Object.keys(fullData).length === 0) {
      return null;
    }

    return {
      firstName: String(fullData.firstName),
      lastName: String(fullData.lastName),
      password: String(fullData.password),
      userId: String(fullData.userId),
      selectedTeam: fullData.selectedTeam ? String(fullData.selectedTeam) : undefined,
      selectedAt: fullData.selectedAt ? String(fullData.selectedAt) : undefined,
    };
  } catch (error) {
    console.error(`Failed to get user by id ${userId}:`, error);
    return null;
  }
}

/**
 * Atomically claim a team for a user
 */
export async function claimTeam(
  teamId: string,
  userId: string
): Promise<{ success: boolean; message: string; team?: TeamWithStatus }> {
  const redis = getRedisClient();
  if (!redis) {
    return { success: false, message: 'Server configuration error' };
  }

  try {
    // Get user's full name for storing with team
    const user = await getUserById(userId);
    if (!user) {
      return { success: false, message: 'ไม่พบข้อมูลผู้ใช้' };
    }

    const fullName = `${user.firstName} ${user.lastName}`;
    const selectedAt = new Date().toISOString();
    const result = await redis.eval(
      CLAIM_TEAM_SCRIPT,
      [TEAM_KEY(teamId)],
      [userId, selectedAt, fullName]
    ) as [number, string];

    const [success, message] = result;

    if (success === 1) {
      // Update user record with selected team
      const userKey = USER_KEY(fullName);
      await redis.hset(userKey, {
        selectedTeam: teamId,
        selectedAt,
      });

      const team = await getTeam(teamId);
      return { success: true, message: 'Team claimed successfully', team: team || undefined };
    }

    return { success: false, message };
  } catch (error) {
    console.error(`Failed to claim team ${teamId}:`, error);
    return { success: false, message: 'Internal server error' };
  }
}

/**
 * Release/unclaim a team (only by the user who claimed it)
 */
export async function releaseTeam(
  teamId: string,
  userId: string
): Promise<{ success: boolean; message: string; team?: TeamWithStatus }> {
  const redis = getRedisClient();
  if (!redis) {
    return { success: false, message: 'Server configuration error' };
  }

  try {
    // Get user's full name for verification
    const user = await getUserById(userId);
    if (!user) {
      return { success: false, message: 'ไม่พบข้อมูลผู้ใช้' };
    }

    const fullName = `${user.firstName} ${user.lastName}`;

    // Lua script for atomic release - only releases if the user is the one who claimed it
    const RELEASE_TEAM_SCRIPT = `
      local teamKey = KEYS[1]
      local userId = ARGV[1]

      local team = redis.call('HGETALL', teamKey)
      if #team == 0 then
        return {0, 'not_found'}
      end

      -- Check if claimed by this user
      local selectedBy = nil
      for i = 1, #team, 2 do
        if team[i] == 'selectedBy' then
          selectedBy = team[i + 1]
          break
        end
      end

      if selectedBy ~= userId then
        return {0, 'not_owner'}
      end

      -- Release the team
      redis.call('HDEL', teamKey, 'selectedBy', 'selectedAt', 'selectorUsername')
      return {1, 'success'}
    `;

    const result = await redis.eval(
      RELEASE_TEAM_SCRIPT,
      [TEAM_KEY(teamId)],
      [userId]
    ) as [number, string];

    const [success, message] = result;

    if (success === 1) {
      // Update user record to remove selected team
      const userKey = USER_KEY(fullName);
      await redis.hdel(userKey, 'selectedTeam', 'selectedAt');

      const team = await getTeam(teamId);
      return { success: true, message: 'Team released successfully', team: team || undefined };
    }

    return { success: false, message };
  } catch (error) {
    console.error(`Failed to release team ${teamId}:`, error);
    return { success: false, message: 'Internal server error' };
  }
}

/**
 * Initialize teams in Redis (for seeding initial data)
 */
export async function initializeTeams(teams: Team[]): Promise<void> {
  const redis = getRedisClient();
  if (!redis) {
    console.error('Redis client not available');
    return;
  }

  try {
    const pipeline = redis.pipeline();

    for (const team of teams) {
      const teamKey = TEAM_KEY(team.id);
      pipeline.hset(teamKey, {
        id: team.id,
        name: team.name,
        description: team.description || '',
        capacity: team.capacity?.toString() || '1',
      });
      pipeline.sadd(TEAMS_SET_KEY, team.id);
    }

    await pipeline.exec();
    console.log(`Initialized ${teams.length} teams in Redis`);
  } catch (error) {
    console.error('Failed to initialize teams:', error);
  }
}

/**
 * Check if a user has already selected a team
 */
export async function getUserSelectedTeam(userId: string): Promise<string | null> {
  const redis = getRedisClient();
  if (!redis) return null;

  try {
    const user = await getUserById(userId);
    return user?.selectedTeam || null;
  } catch {
    return null;
  }
}

/**
 * Reset all team selections (for testing/admin)
 */
export async function resetAllSelections(): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;

  try {
    const teamIds = await redis.smembers(TEAMS_SET_KEY);
    if (!teamIds || teamIds.length === 0) return;

    const pipeline = redis.pipeline();
    for (const teamId of teamIds) {
      pipeline.hdel(TEAM_KEY(teamId as string), 'selectedBy', 'selectedAt', 'selectorUsername');
    }
    await pipeline.exec();
  } catch (error) {
    console.error('Failed to reset selections:', error);
  }
}