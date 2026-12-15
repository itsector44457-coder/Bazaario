
'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  X,
  ArrowRight,
  Sparkles,
  Clock3,
  TrendingUp,
  CornerDownLeft,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useSearchSuggestions } from '@/lib/hooks/useSearch';

interface SearchBarProps {
  placeholder?: string;
  initialQuery?: string;
  onSearch?: (query: string) => void;
  className?: string;
}

const POPULAR_SEARCHES = [
  'Organic Cold-Pressed Oils',
  'Noise Cancelling Headphones',
  'Matcha Tea Set',
  'Fresh Alphonso Mangoes',
  'Italian Leather Bag',
  'Handmade Scented Candles',
];

export default function SearchBar({
  placeholder = 'Search products, shops or categories...',
  initialQuery = '',
  onSearch,
  className = '',
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const router = useRouter();
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: liveSuggestions = [] } = useSearchSuggestions(query);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsFocused(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close dropdown with Escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFocused(false);
        inputRef.current?.blur();
      }
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      inputRef.current?.focus();
      return;
    }

    setRecentSearches((previous) => [
      trimmedQuery,
      ...previous.filter(
        (item) => item.toLowerCase() !== trimmedQuery.toLowerCase()
      ),
    ].slice(0, 5));

    if (onSearch) {
      onSearch(trimmedQuery);
    } else {
      router.push(`/search?q=${encodeURIComponent(trimmedQuery)}`);
    }

    setIsFocused(false);
    inputRef.current?.blur();
  };

  const handleQuickSelect = (text: string) => {
    setQuery(text);

    setRecentSearches((previous) => [
      text,
      ...previous.filter(
        (item) => item.toLowerCase() !== text.toLowerCase()
      ),
    ].slice(0, 5));

    if (onSearch) {
      onSearch(text);
    } else {
      router.push(`/search?q=${encodeURIComponent(text)}`);
    }

    setIsFocused(false);
    inputRef.current?.blur();
  };

  const clearSearch = () => {
    setQuery('');
    inputRef.current?.focus();
    onSearch?.('');
  };

  return (
    <div
      ref={searchContainerRef}
      className={`relative w-full max-w-2xl ${className}`}
    >
      {/* Search Form */}
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="relative w-full"
      >
        <div
          className={`
            relative flex items-center w-full
            rounded-xl sm:rounded-2xl
            border bg-slate-50
            pl-3.5 sm:pl-4 pr-1.5 py-1.5
            transition-all duration-300
            ${
              isFocused
                ? 'border-emerald-500 bg-white ring-4 ring-emerald-500/10 shadow-lg shadow-emerald-900/5'
                : 'border-slate-200 hover:border-emerald-300 hover:bg-white'
            }
          `}
        >
          {/* Search Icon */}
          <Search
            className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-colors ${
              isFocused ? 'text-emerald-600' : 'text-slate-400'
            }`}
          />

          {/* Input */}
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            placeholder={placeholder}
            aria-label="Search products, shops or categories"
            aria-expanded={isFocused}
            aria-controls="search-suggestions"
            autoComplete="off"
            className="
              w-full min-w-0 bg-transparent
              px-3 py-2
              text-xs sm:text-sm font-medium text-slate-900
              placeholder:text-slate-400
              outline-none
            "
          />

          {/* Clear Button */}
          {query.length > 0 && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="
                mr-1 p-1.5 rounded-full shrink-0
                text-slate-400 hover:text-slate-700
                hover:bg-slate-100 transition
              "
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Search Button */}
          <button
            type="submit"
            className="
              flex items-center justify-center gap-2 shrink-0
              rounded-lg sm:rounded-xl
              bg-gradient-to-r from-emerald-500 to-emerald-600
              hover:from-emerald-600 hover:to-emerald-700
              active:scale-[0.97]
              px-3.5 sm:px-5 py-2.5
              text-xs sm:text-sm font-bold text-white
              shadow-md shadow-emerald-600/20
              transition-all duration-200
            "
          >
            <Search className="w-4 h-4 sm:hidden" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </div>
      </form>

      {/* Suggestions Dropdown */}
      {isFocused && (
        <div
          id="search-suggestions"
          className="
            absolute left-0 top-full mt-2
            z-50 w-full overflow-hidden
            rounded-2xl border border-slate-100
            bg-white shadow-2xl shadow-slate-900/10
            animate-in fade-in slide-in-from-top-2 duration-200
          "
        >
          {/* Live Suggestions or Trending Searches */}
          <div className="p-4 sm:p-5">
            {liveSuggestions.length > 0 && (
              <div className="mb-4 pb-3 border-b border-slate-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-2">
                  Matching Products
                </p>
                <div className="space-y-1">
                  {liveSuggestions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleQuickSelect(item)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <span className="flex items-center gap-2">
                        <Search className="h-3.5 w-3.5 text-emerald-600" />
                        {item}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50">
                  <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Trending Searches
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Popular searches on Bazaario
                  </p>
                </div>
              </div>

              <Sparkles className="h-4 w-4 text-emerald-500" />
            </div>

            <div className="flex flex-wrap gap-2">
              {POPULAR_SEARCHES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleQuickSelect(item)}
                  className="
                    group flex items-center gap-1.5
                    rounded-xl border border-slate-200
                    bg-slate-50 px-3 py-2
                    text-left text-[11px] sm:text-xs font-medium
                    text-slate-600
                    transition-all duration-200
                    hover:border-emerald-200
                    hover:bg-emerald-50 hover:text-emerald-700
                  "
                >
                  <span>{item}</span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                </button>
              ))}
            </div>
          </div>

          {/* Recent Searches */}
          {recentSearches.length > 0 && (
            <div className="border-t border-slate-100 px-4 py-3 sm:px-5">
              <div className="mb-2 flex items-center gap-2">
                <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Recent Searches
                </span>
              </div>

              <div className="space-y-1">
                {recentSearches.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleQuickSelect(item)}
                    className="
                      flex w-full items-center justify-between
                      rounded-lg px-2.5 py-2
                      text-left text-xs text-slate-600
                      transition hover:bg-emerald-50 hover:text-emerald-700
                    "
                  >
                    <span className="flex items-center gap-2">
                      <Clock3 className="h-3 w-3 text-slate-300" />
                      {item}
                    </span>

                    <CornerDownLeft className="h-3 w-3 text-slate-300" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="
            flex items-center justify-between gap-2
            border-t border-slate-100
            bg-slate-50/80 px-4 py-3 sm:px-5
          ">
            <span className="text-[10px] text-slate-400">
              Find products, shops and categories
            </span>

            <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-700">
              Press Enter to search
              <CornerDownLeft className="h-3 w-3" />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
