'use client';

import { useQuery } from '@tanstack/react-query';
import { search, getSuggestions } from '../api/search';
import type { SearchQuery } from '../api/search';

export function useSearch(query: SearchQuery) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: () => search(query),
    staleTime: 60 * 1000,
  });
}

export function useSearchSuggestions(q: string) {
  return useQuery({
    queryKey: ['search', 'suggestions', q],
    queryFn: () => getSuggestions(q),
    enabled: q.trim().length >= 2,
    staleTime: 5 * 60 * 1000,
  });
}
