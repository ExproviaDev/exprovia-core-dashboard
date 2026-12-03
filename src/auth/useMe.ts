'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Me } from './nav';

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<Me>('/auth/me'),
    retry: false,
    staleTime: 5 * 60_000,
  });
}
