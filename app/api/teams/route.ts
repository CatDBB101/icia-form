import { NextResponse } from 'next/server';
import { getAllTeams } from '@/lib/redis';
import { TeamsResponse } from '@/lib/types';

export async function GET(): Promise<NextResponse<TeamsResponse>> {
  try {
    console.log('API /api/teams called');
    console.log('UPSTASH_REDIS_REST_URL:', process.env.UPSTASH_REDIS_REST_URL ? 'SET' : 'NOT SET');
    console.log('UPSTASH_REDIS_REST_TOKEN:', process.env.UPSTASH_REDIS_REST_TOKEN ? 'SET' : 'NOT SET');
    const teams = await getAllTeams();
    console.log('Teams fetched:', teams.length);
    return NextResponse.json({ teams });
  } catch (error) {
    console.error('API /api/teams error:', error);
    return NextResponse.json({ teams: [] }, { status: 500 });
  }
}