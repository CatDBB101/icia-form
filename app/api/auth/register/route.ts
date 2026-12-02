import { NextRequest, NextResponse } from 'next/server';
import { registerUser } from '@/lib/redis';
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

    if (firstName.trim().length < 1 || lastName.trim().length < 1) {
      return NextResponse.json(
        { success: false, message: 'ชื่อและนามสกุลต้องมีอย่างน้อย 1 ตัวอักษร' },
        { status: 400 }
      );
    }

    if (password.length < 4) {
      return NextResponse.json(
        { success: false, message: 'รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร' },
        { status: 400 }
      );
    }

    const result = await registerUser(firstName.trim(), lastName.trim(), password);

    if (result.success && result.user) {
      return NextResponse.json({
        success: true,
        message: result.message,
        user: result.user,
      });
    }

    return NextResponse.json(
      { success: false, message: result.message },
      { status: 400 }
    );
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}