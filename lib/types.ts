/**
 * Type definitions for the Staff Form Team Selection app
 */

export interface TeamMember {
  name: string;
  nickname: string;
  gender: 'male' | 'female' | 'pending';
}

export interface Team {
  id: string;
  name: string;
  school?: string;
  description?: string;
  members?: TeamMember[];
  maleCount?: number;
  femaleCount?: number;
  pendingCount?: number;
  capacity?: number;
}

export interface TeamWithStatus extends Team {
  selectedBy?: string;
  selectedAt?: string;
  selectorUsername?: string;
  isAvailable: boolean;
}

export interface UserInfo {
  firstName: string;
  lastName: string;
  password: string;
  userId: string;
}

export interface UserRecord {
  firstName: string;
  lastName: string;
  password: string;
  userId: string;
  selectedTeam?: string;
  selectedAt?: string;
}

export interface ClaimTeamRequest {
  userId: string;
}

export interface ClaimTeamResponse {
  success: boolean;
  message: string;
  team?: TeamWithStatus;
}

export interface TeamsResponse {
  teams: TeamWithStatus[];
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: UserInfo;
}