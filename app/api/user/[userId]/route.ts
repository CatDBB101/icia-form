import { NextRequest, NextResponse } from 'next/server';
import { getUserById } from '@/lib/redis';
import { UserRecord } from '@/lib/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
): Promise<NextResponse<{ user: UserRecord | null }>> {
  try {
    const { userId } = await params;

    if (!userId) {
      return NextResponse.json({ user: null }, { status: 400 });
    }

    const user = await getUserById(userId);
    return NextResponse.json({ user });
  } catch (error) {
    console.error('API /api/user/[userId] error:', error);
    return NextResponse.json({ user: null }, { status: 500 });
  }
}