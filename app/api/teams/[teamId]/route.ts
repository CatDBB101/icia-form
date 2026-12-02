import { NextRequest, NextResponse } from 'next/server';
import { claimTeam, getTeam } from '@/lib/redis';
import { ClaimTeamResponse, TeamWithStatus } from '@/lib/types';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ teamId: string }> }
): Promise<NextResponse<ClaimTeamResponse>> {
  try {
    const { teamId } = await params;
    const body = await request.json();

    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'ข้อมูลไม่ครบถ้วน' },
        { status: 400 }
      );
    }

    const result = await claimTeam(teamId, userId);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: result.message,
        team: result.team,
      });
    }

    // Return appropriate status code based on error
    const status = result.message === 'not_found' ? 404 : result.message === 'already_claimed' ? 409 : 500;
    return NextResponse.json(
      { success: false, message: result.message },
      { status }
    );
  } catch (error) {
    console.error(`API /api/teams/[teamId] error:`, error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Also support GET for single team
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ teamId: string }> }
): Promise<NextResponse<{ team: TeamWithStatus | null }>> {
  try {
    const { teamId } = await params;
    const team = await getTeam(teamId);
    return NextResponse.json({ team });
  } catch (error) {
    console.error(`API /api/teams/[teamId] GET error:`, error);
    return NextResponse.json({ team: null }, { status: 500 });
  }
}