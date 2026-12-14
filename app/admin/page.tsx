'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Benefit, BankName } from '@/types';
import { getBenefitRepository } from '@/lib/repositories';
import { getMilitaryPayInfo } from '@/lib/benefit-calculator';
import { adminAuthService, AdminUser } from '@/lib/auth/admin-auth';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { BenefitEditModal } from '@/components/admin/BenefitEditModal';
import {
  ShieldCheck,
  LogOut,
  ArrowLeft,
  Plus,
  Search,
  RotateCcw,
  Edit2,
  Trash2,
  Database,
  AlertCircle,
} from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [loading, setLoading] = useState(true);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [selectedBank, setSelectedBank] = useState<BankName | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingBenefit, setEditingBenefit] = useState<Benefit | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const repository = useMemo(() => getBenefitRepository(), []);
  const isSupabaseLive = isSupabaseConfigured();

  const refreshBenefits = useCallback(async () => {
    setLoading(true);
    try {
      const data = await repository.getBenefits();
      setBenefits(data);
    } finally {
      setLoading(false);
    }
  }, [repository]);

  // Supabase Auth 세션 확인 및 상태 변경 구독
  useEffect(() => {
    let ignore = false;

    adminAuthService
      .getActiveAdminSession()
      .then((session) => {
        if (ignore) return;
        setAdminUser(session);
        setAuthChecked(true);
        if (!session) {
          router.replace('/admin/login');
        }
      })
      .catch(() => {
        if (ignore) return;
        setAdminUser(null);
        setAuthChecked(true);
        router.replace('/admin/login');
      });

    const unsubscribe = adminAuthService.onAuthStateChange((user) => {
      if (ignore) return;
      setAdminUser(user);
      if (!user) {
        router.replace('/admin/login');
      }
    });

    return () => {
      ignore = true;
      unsubscribe();
    };
  }, [router]);

  // 인증 완료 후 데이터 로드
  useEffect(() => {
    if (!authChecked || !adminUser) return;

    let ignore = false;
    repository
      .getBenefits()
      .then((data) => {
        if (!ignore) {
          setBenefits(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [authChecked, adminUser, repository]);

  const handleLogout = async () => {
    await adminAuthService.signOut();
    router.replace('/admin/login');
  };

  const handleOpenEdit = (benefit: Benefit) => {
    setEditingBenefit(benefit);
    setIsEditModalOpen(true);
  };

  const handleOpenCreate = () => {
    const newDraft: Benefit = {
      id: '',
      card_id: selectedBank === '신한은행' ? 'card-shinhan' : selectedBank === '하나은행' ? 'card-hana' : 'card-ibk',
      bank_name: selectedBank === 'ALL' ? '신한은행' : selectedBank,
      title: '새로운 혜택 항목',
      detail: '혜택에 대한 약관 상세 설명을 입력하세요.',
      search_tags: ['신규'],
      base_performance: 0,
      special_rules: {
        benefit_type: 'cashback',
        rate_percent: 10,
        monthly_cap: 5000,
        spend_requirement_waived: true,
      },
    };
    setEditingBenefit(newDraft);
    setIsEditModalOpen(true);
  };

  const handleSaveBenefit = async (updated: Benefit) => {
    if (updated.id) {
      await repository.updateBenefit(updated.id, updated);
    } else {
      await repository.createBenefit(updated);
    }
    await refreshBenefits();
  };

  const handleDeleteBenefit = async (id: string, title: string) => {
    if (confirm(`'${title}' 혜택을 삭제하시겠습니까?`)) {
      await repository.deleteBenefit(id);
      await refreshBenefits();
    }
  };

  const handleResetSeed = async () => {
    if (confirm('모든 혜택 데이터를 SQL 시드 v3 초기 상태로 재설정하시겠습니까? (로컬 수정내역 초기화)')) {
      try {
        await repository.resetToDefaults();
        await refreshBenefits();
      } catch (err) {
        alert(err instanceof Error ? err.message : '초기화 중 오류가 발생했습니다.');
      }
    }
  };

  // 필터링된 혜택 목록
  const filteredBenefits = benefits.filter((b) => {
    if (selectedBank !== 'ALL' && b.bank_name !== selectedBank) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const inTitle = b.title.toLowerCase().includes(q);
      const inDetail = b.detail.toLowerCase().includes(q);
      const inTags = b.search_tags.some((t) => t.toLowerCase().includes(q));
      if (!inTitle && !inDetail && !inTags) return false;
    }
    return true;
  });

  const shinhanCount = benefits.filter((b) => b.bank_name === '신한은행').length;
  const hanaCount = benefits.filter((b) => b.bank_name === '하나은행').length;
  const ibkCount = benefits.filter((b) => b.bank_name === 'IBK기업은행').length;

  if (!adminUser || loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white text-xs">
        관리자 콘솔을 로드하는 중...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* 1. 어드민 탑 헤더 */}
      <header className="bg-slate-900 text-white px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-sm tracking-tight text-white">
                나라사랑카드 혜택 관리자 콘솔
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 border border-slate-700 text-slate-300">
                v3.0 Seed
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              은행별 혜택 및 전월실적 규칙(JSONB) 실시간 편집기
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {/* DB 상태 뱃지 */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300">
            <Database className="w-3.5 h-3.5 text-blue-400" />
            <span>
              {isSupabaseLive ? (
                <strong className="text-emerald-400">Supabase 연결됨</strong>
              ) : (
                <span className="text-amber-300">Mock Provider (로컬 영속화)</span>
              )}
            </span>
          </div>

          <div className="text-slate-400 hidden sm:block">
            관리자: <strong className="text-white">{adminUser.email}</strong>
          </div>

          <Link
            href="/"
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>사용자 앱 보기</span>
          </Link>

          <button
            onClick={handleLogout}
            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
            title="로그아웃"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 2. 메인 대시보드 본문 */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* Supabase 연동 안내 배너 */}
        {!isSupabaseLive && (
          <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-xs flex items-start gap-3 text-xs text-amber-900">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-bold text-amber-950">
                현재 Mock Provider 모드로 동작 중입니다 (로컬스토리지 실시간 영속화)
              </h2>
              <p className="text-amber-800 leading-relaxed">
                여기서 혜택을 추가하거나 수정한 내용은 브라우저에 즉시 저장되어 사용자 검색 화면에 100% 실시간 반영됩니다.
                추후 <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">.env.local</code>에 Supabase URL 및 Key를 입력하시면 즉시 원격 Supabase DB로 동기화됩니다.
              </p>
            </div>
          </div>
        )}

        {/* 3. 은행별 탭 & 액션 바 */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex flex-wrap items-center justify-between gap-4">
          {/* 은행별 탭 */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setSelectedBank('ALL')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedBank === 'ALL'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              전체 카드 ({benefits.length})
            </button>
            <button
              onClick={() => setSelectedBank('신한은행')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedBank === '신한은행'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              신한카드 ({shinhanCount})
            </button>
            <button
              onClick={() => setSelectedBank('하나은행')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedBank === '하나은행'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-teal-50 text-teal-700 hover:bg-teal-100'
              }`}
            >
              하나카드 ({hanaCount})
            </button>
            <button
              onClick={() => setSelectedBank('IBK기업은행')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedBank === 'IBK기업은행'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              }`}
            >
              IBK기업은행 ({ibkCount})
            </button>
          </div>

          {/* 검색 및 신규 추가 버튼 */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="혜택명, 태그 검색..."
                className="w-full bg-slate-50 border border-slate-200 pl-8 pr-3 py-1.5 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              onClick={handleOpenCreate}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>신규 혜택 등록</span>
            </button>

            <button
              onClick={handleResetSeed}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-slate-100 rounded-xl transition-colors shrink-0"
              title="시드 데이터 초기화"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4. 혜택 데이터 테이블 */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="py-3 px-4">은행 / 카드</th>
                  <th className="py-3 px-4">혜택명 & 키워드</th>
                  <th className="py-3 px-4">유형</th>
                  <th className="py-3 px-4">전월 실적 구간</th>
                  <th className="py-3 px-4">월 한도 / 할인율</th>
                  <th className="py-3 px-4">특수 조건</th>
                  <th className="py-3 px-4 text-center">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredBenefits.map((b) => {
                  const rules = b.special_rules || {};
                  const isPayTransfer = getMilitaryPayInfo(b).isRelated;
                  const isIntegrated = rules.limit_scope === 'card_life_service_integrated';

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* 발급 은행 */}
                      <td className="py-3 px-4 font-bold whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] ${
                            b.bank_name === '신한은행'
                              ? 'bg-blue-50 text-blue-700'
                              : b.bank_name === '하나은행'
                              ? 'bg-teal-50 text-teal-700'
                              : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {b.bank_name}
                        </span>
                      </td>

                      {/* 혜택명 & 태그 */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-bold text-slate-900 line-clamp-1">{b.title}</div>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          {b.search_tags.slice(0, 3).map((t, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded"
                            >
                              #{t}
                            </span>
                          ))}
                          {b.search_tags.length > 3 && (
                            <span className="text-[10px] text-slate-400">
                              +{b.search_tags.length - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 혜택 유형 */}
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {rules.benefit_type || 'cashback'}
                      </td>

                      {/* 실적 구간 */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {rules.spend_requirement_waived ? (
                          <span className="text-emerald-700 font-semibold text-[11px]">
                            실적면제
                          </span>
                        ) : rules.spend_tiers && rules.spend_tiers.length > 0 ? (
                          <span className="text-blue-700 font-semibold text-[11px]">
                            {rules.spend_tiers.length}개 구간 표
                          </span>
                        ) : (
                          <span className="text-slate-600 text-[11px]">
                            {b.base_performance ? `${b.base_performance.toLocaleString()}원 이상` : '-'}
                          </span>
                        )}
                      </td>

                      {/* 월 한도 / 할인율 */}
                      <td className="py-3 px-4 whitespace-nowrap font-medium">
                        {rules.monthly_cap ? (
                          <span className="font-bold text-slate-900">
                            월 {rules.monthly_cap.toLocaleString()}원
                          </span>
                        ) : rules.rate_percent ? (
                          <span className="font-bold text-blue-600">{rules.rate_percent}%</span>
                        ) : (
                          <span className="text-slate-400">약관 기준</span>
                        )}
                      </td>

                      {/* 특수 조건 배지 */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          {isPayTransfer && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 text-blue-800 font-semibold">
                              급여이체
                            </span>
                          )}
                          {isIntegrated && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-100 text-amber-800 font-semibold">
                              통합한도
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 관리 액션 */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(b)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="수정하기"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteBenefit(b.id, b.title)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="삭제하기"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-50 border-t border-slate-200 text-right text-xs text-slate-500 font-medium">
            현재 표시 중인 혜택: {filteredBenefits.length}건 / 전체 {benefits.length}건
          </div>
        </div>
      </main>

      {/* 5. 혜택 수정/등록 모달 */}
      <BenefitEditModal
        benefit={editingBenefit}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveBenefit}
      />
    </div>
  );
}
