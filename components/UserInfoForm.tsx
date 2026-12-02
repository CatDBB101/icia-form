'use client';

import { useState, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { getUserId, saveUserId } from '@/lib/localStorage';

interface FormData {
  firstName: string;
  lastName: string;
  password: string;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  password?: string;
  general?: string;
}

export function AuthForm() {
  const router = useRouter();
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    password: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkedSession, setCheckedSession] = useState(false);

  // Check for existing session on mount
  useEffect(() => {
    const userId = getUserId();
    if (userId) {
      // Has session, redirect to selection page
      router.push('/select');
    }
    setCheckedSession(true);
  }, [router]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    const firstName = formData.firstName || '';
    const lastName = formData.lastName || '';

    if (!firstName.trim()) {
      newErrors.firstName = 'กรุณากรอกชื่อ';
    } else if (firstName.trim().length < 1) {
      newErrors.firstName = 'ชื่อต้องมีอย่างน้อย 1 ตัวอักษร';
    }

    if (!lastName.trim()) {
      newErrors.lastName = 'กรุณากรอกนามสกุล';
    } else if (lastName.trim().length < 1) {
      newErrors.lastName = 'นามสกุลต้องมีอย่างน้อย 1 ตัวอักษร';
    }

    if (!formData.password) {
      newErrors.password = 'กรุณากรอกรหัสผ่าน';
    } else if (formData.password.length < 4) {
      newErrors.password = 'รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
    if (errors.general) {
      setErrors(prev => ({ ...prev, general: undefined }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);
    setErrors({});

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          password: formData.password,
        }),
      });

      const data = await res.json();

      if (data.success && data.user) {
        saveUserId(data.user.userId);
        router.push('/select');
        router.refresh();
      } else {
        setErrors({ general: data.message || 'เกิดข้อผิดพลาด' });
      }
    } catch (error) {
      console.error('Auth error:', error);
      setErrors({ general: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show minimal loading while checking session
  if (!checkedSession) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="w-8 h-8 mx-auto mb-3 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400">กำลังตรวจสอบ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
      <Card variant="bordered" padding="lg" className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">เข้าสู่ระบบ</CardTitle>
          <CardDescription>
            กรอกชื่อ-นามสกุลและรหัสผ่านเพื่อเลือกทีม
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="ชื่อ"
                name="firstName"
                type="text"
                value={formData.firstName}
                onChange={handleChange}
                error={errors.firstName}
                placeholder="เช่น สมชาย"
                autoComplete="given-name"
                autoFocus
                disabled={isSubmitting}
              />
              <Input
                label="นามสกุล"
                name="lastName"
                type="text"
                value={formData.lastName}
                onChange={handleChange}
                error={errors.lastName}
                placeholder="เช่น ใจดี"
                autoComplete="family-name"
                disabled={isSubmitting}
              />
            </div>
            <Input
              label="รหัสผ่าน"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              error={errors.password}
              placeholder="รหัสผ่านอย่างน้อย 4 ตัวอักษร"
              autoComplete="current-password"
              disabled={isSubmitting}
            />

            {errors.general && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800">
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                  {errors.general}
                </p>
              </div>
            )}

            <Button
              type="submit"
              className="w-full mt-2"
              size="lg"
              loading={isSubmitting}
            >
              เข้าสู่ระบบ
            </Button>
          </form>
        </CardContent>
        <CardFooter className="text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            หากยังไม่มีบัญชี กรุณาติดต่อผู้ดูแลระบบ
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}