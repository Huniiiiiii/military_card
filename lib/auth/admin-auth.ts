import { isSupabaseConfigured } from '@/lib/supabase/client';

const ADMIN_SESSION_KEY = 'narasarang_admin_session_v3';

export interface AdminUser {
  email: string;
  is_admin: boolean;
}

export class AdminAuthService {
  getAdminSession(): AdminUser | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(ADMIN_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  async signInWithEmail(email: string, password?: string): Promise<{ success: boolean; error?: string }> {
    if (isSupabaseConfigured()) {
      // Supabase Auth 연동 준비
      if (password) {
        // const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      }
    }

    // Mock 인증 (간편 로그인 및 개발 검증용)
    if (!email || !email.includes('@')) {
      return { success: false, error: '유효한 이메일 주소를 입력해 주세요.' };
    }

    const session: AdminUser = {
      email,
      is_admin: true,
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    }

    return { success: true };
  }

  async signOut(): Promise<void> {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    }
  }
}

export const adminAuthService = new AdminAuthService();

