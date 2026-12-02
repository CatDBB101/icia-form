import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser } from '@/lib/redis';
import { AuthResponse } from '@/lib/types';

export async function POST(request: NextRequest): Promise<NextResponse<AuthResponse>> {
  try {
    const body = await request.json();
    const { firstName, lastName, password } = body;

    if (!firstName || !lastName || !password) {
      return NextResponse.json(
        { success: false, message: 'กรุณากรอกชื่อ นามสกุล และรหัสผ่าน' },
        { status: 400 }
      );
    }

    const result = await authenticateUser(firstName.trim(), lastName.trim(), password);

    if (result.success && result.user) {
      return NextResponse.json({
        success: true,
        message: result.message,
        user: result.user,
      });
    }

    return NextResponse.json(
      { success: false, message: result.message },
      { status: 401 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}