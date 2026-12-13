import { IBenefitRepository } from './benefit-repository.interface';
import { mockBenefitRepository } from './mock-benefit-repository';
import { supabaseBenefitRepository } from './supabase-benefit-repository';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export function getBenefitRepository(): IBenefitRepository {
  if (isSupabaseConfigured()) {
    return supabaseBenefitRepository;
  }
  return mockBenefitRepository;
}

export * from './benefit-repository.interface';
export * from './mock-benefit-repository';
export * from './supabase-benefit-repository';

