import { NextRequest, NextResponse } from 'next/server';
import { releaseTeam, getTeam } from '@/lib/redis';
import { TeamWithStatus } from '@/lib/types';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ teamId: string }> }
): Promise<NextResponse<{ success: boolean; message: string; team?: TeamWithStatus }>> {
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

    const result = await releaseTeam(teamId, userId);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: result.message,
        team: result.team,
      });
    }

    // Return appropriate status code based on error
    const status = result.message === 'not_found' ? 404 : result.message === 'not_owner' ? 403 : 500;
    return NextResponse.json(
      { success: false, message: result.message },
      { status }
    );
  } catch (error) {
    console.error(`API /api/teams/[teamId]/release error:`, error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}