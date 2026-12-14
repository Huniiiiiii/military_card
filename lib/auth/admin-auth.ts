import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';

const ADMIN_SESSION_KEY = 'narasarang_admin_session_v3';

export interface AdminUser {
  id?: string;
  email: string;
  is_admin: boolean;
}

function mapSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.';
  }
  if (lower.includes('email not confirmed')) {
    return '이메일 인증이 완료되지 않은 계정입니다. Supabase 대시보드에서 계정을 확인해 주세요.';
  }
  if (lower.includes('too many requests')) {
    return '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  }
  return message || 'Supabase 로그인에 실패했습니다.';
}

export class AdminAuthService {
  /**
   * 동기 세션 조회 (Mock 모드 전용 폴백)
   */
  getAdminSession(): AdminUser | null {
    if (typeof window === 'undefined') return null;
    if (isSupabaseConfigured()) return null;
    try {
      const raw = localStorage.getItem(ADMIN_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  /**
   * 현재 활성화된 관리자 세션 조회 (Supabase Auth 세션 우선 검증)
   */
  async getActiveAdminSession(): Promise<AdminUser | null> {
    if (typeof window === 'undefined') return null;

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (!supabase) return null;

      try {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data?.user?.email) {
          return null;
        }
        return {
          id: data.user.id,
          email: data.user.email,
          is_admin: true,
        };
      } catch {
        return null;
      }
    }

    return this.getAdminSession();
  }

  /**
   * 관리자 이메일/비밀번호 로그인
   */
  async signInWithEmail(
    email: string,
    password?: string
  ): Promise<{ success: boolean; error?: string }> {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      return { success: false, error: '유효한 이메일 주소를 입력해 주세요.' };
    }

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (!supabase) {
        return { success: false, error: 'Supabase 클라이언트를 초기화할 수 없습니다.' };
      }

      if (!password || password.trim().length === 0) {
        return { success: false, error: '비밀번호를 입력해 주세요.' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.user) {
        return {
          success: false,
          error: mapSupabaseAuthError(error?.message || ''),
        };
      }

      return { success: true };
    }

    // Mock 인증 (Supabase 미설정 로컬 개발용)
    const session: AdminUser = {
      email: trimmedEmail,
      is_admin: true,
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    }

    return { success: true };
  }

  /**
   * 관리자 로그아웃
   */
  async signOut(): Promise<void> {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }

    if (typeof window !== 'undefined') {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    }
  }

  /**
   * Supabase Auth 상태 변경 구독
   */
  onAuthStateChange(callback: (user: AdminUser | null) => void): () => void {
    if (!isSupabaseConfigured()) {
      return () => {};
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return () => {};
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.email) {
        callback({
          id: session.user.id,
          email: session.user.email,
          is_admin: true,
        });
      } else {
        callback(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }
}

export const adminAuthService = new AdminAuthService();
