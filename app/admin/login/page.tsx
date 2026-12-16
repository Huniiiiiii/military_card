'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { adminAuthService } from '@/lib/auth/admin-auth';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { ShieldCheck, Lock, Mail, ArrowLeft, KeyRound, Database } from 'lucide-react';
import Link from 'next/link';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isSupabaseLive = isSupabaseConfigured();

  useEffect(() => {
    let ignore = false;
    adminAuthService.getActiveAdminSession().then((session) => {
      if (!ignore && session) {
        router.replace('/admin');
      }
    });
    return () => {
      ignore = true;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await adminAuthService.signInWithEmail(email, password);
      if (result.success) {
        router.push('/admin');
      } else {
        setError(result.error || '이메일이나 비밀번호를 다시 확인해 주세요.');
      }
    } catch {
      setError('잠시 문제가 생겼어요. 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickMockLogin = async () => {
    setEmail('admin@narasarang.kr');
    setLoading(true);
    await adminAuthService.signInWithEmail('admin@narasarang.kr', 'admin1234');
    router.push('/admin');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-700 font-semibold mb-3 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            사용자 화면으로 돌아가기
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900">
                관리자 콘솔 로그인
              </h1>
              <p className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5">
                <Database className="w-3 h-3 text-emerald-600" />
                {isSupabaseLive ? 'Supabase Auth 연결됨' : '로컬 Mock 인증 모드'}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              관리자 이메일
            </label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-slate-600 absolute left-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@narasarang.kr"
                className="w-full bg-slate-50 border border-slate-200 pl-9 pr-3 py-2.5 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              비밀번호
            </label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-slate-600 absolute left-3" />
              <input
                type="password"
                required={isSupabaseLive}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-200 pl-9 pr-3 py-2.5 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors shadow-sm disabled:opacity-50"
          >
            {loading ? '로그인 중...' : '이메일로 로그인'}
          </button>
        </form>

        {!isSupabaseLive && (
          <div className="relative border-t border-slate-100 pt-4">
            <div className="text-center mb-3">
              <span className="text-[11px] text-slate-600 bg-white px-2">
                개발 및 테스트 검증용
              </span>
            </div>

            <button
              onClick={handleQuickMockLogin}
              type="button"
              className="w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>테스트 관리자로 바로 시작하기</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

