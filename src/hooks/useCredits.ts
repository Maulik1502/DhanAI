'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useApiQuery } from '@/hooks/useApi';

export interface CreditUseCaseItem {
  key: string;
  label: string;
  creditCost: number;
  isActive: boolean;
}

export interface UserCreditsData {
  balance: number;
  maxBalance: number;
  plan: string;
  lifetimeEarned: number;
  lifetimeUsed: number;
  lastMonthlyTopUp: string | null;
  hasOverride: boolean;
  useCases: CreditUseCaseItem[];
  nextTopUpDate: string;
}

export const CREDITS_QUERY_KEY = ['user-credits'] as const;
export const CREDITS_UPDATED_EVENT = 'dhanai:credits-updated';

/**
 * Global helper to notify all credit-listening components to refetch their balance.
 * Can be called anywhere (even outside React components).
 */
export function broadcastCreditsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CREDITS_UPDATED_EVENT));
  }
}

export function useCredits() {
  const queryClient = useQueryClient();

  const query = useApiQuery<UserCreditsData>(
    CREDITS_QUERY_KEY,
    '/api/user/credits',
    {
      staleTime: 1000 * 30, // 30 seconds fresh
      refetchOnWindowFocus: true,
    }
  );

  // Listen to window custom event to instantly invalidate queries
  useEffect(() => {
    const handleUpdate = () => {
      queryClient.invalidateQueries({ queryKey: CREDITS_QUERY_KEY });
    };

    window.addEventListener(CREDITS_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(CREDITS_UPDATED_EVENT, handleUpdate);
    };
  }, [queryClient]);

  const refreshCredits = async () => {
    await queryClient.invalidateQueries({ queryKey: CREDITS_QUERY_KEY });
  };

  /**
   * Optimistically decrement credit balance by amount (default 1)
   */
  const deductOptimistic = (amount: number = 1) => {
    queryClient.setQueryData<UserCreditsData>(CREDITS_QUERY_KEY, (old) => {
      if (!old) return old;
      const nextBalance = Math.max(0, old.balance - amount);
      return {
        ...old,
        balance: nextBalance,
        lifetimeUsed: old.lifetimeUsed + (old.balance - nextBalance),
      };
    });
  };

  return {
    credits: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refreshCredits,
    deductOptimistic,
    broadcastCreditsUpdated,
  };
}
