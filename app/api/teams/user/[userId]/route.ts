import { NextRequest, NextResponse } from 'next/server';
import { getUserSelectedTeam } from '@/lib/redis';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
): Promise<NextResponse<{ teamId: string | null }>> {
  try {
    const { userId } = await params;

    if (!userId) {
      return NextResponse.json({ teamId: null }, { status: 400 });
    }

    const teamId = await getUserSelectedTeam(userId);
    return NextResponse.json({ teamId });
  } catch (error) {
    console.error('API /api/teams/user/[userId] error:', error);
    return NextResponse.json({ teamId: null }, { status: 500 });
  }
}