'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useStartupPopup } from '@/lib/hooks/useStorefront';

const SESSION_KEY_PREFIX = 'bazaario_startup_popup_session:';
const DAY_KEY_PREFIX = 'bazaario_startup_popup_day:';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function shouldDisplayPopup(frequency: string, versionKey: string): boolean {
  try {
    if (frequency === 'always') return true;
    if (frequency === 'once_per_session') {
      return window.sessionStorage.getItem(SESSION_KEY_PREFIX + versionKey) !== '1';
    }
    if (frequency === 'once_per_day') {
      const raw = window.localStorage.getItem(DAY_KEY_PREFIX + versionKey);
      if (!raw) return true;
      return Date.now() - Number(raw) > ONE_DAY_MS;
    }
    return true;
  } catch {
    return true;
  }
}

function markPopupSeen(frequency: string, versionKey: string): void {
  try {
    if (frequency === 'once_per_session') {
      window.sessionStorage.setItem(SESSION_KEY_PREFIX + versionKey, '1');
    } else if (frequency === 'once_per_day') {
      window.localStorage.setItem(DAY_KEY_PREFIX + versionKey, String(Date.now()));
    }
  } catch {
    // ignore storage errors
  }
}

export default function StartupPopup() {
  const { data: popup } = useStartupPopup();
  const [isOpen, setIsOpen] = useState(false);

  const versionKey = popup?.updated_at || popup?.title || 'default';

  useEffect(() => {
    if (!popup || !popup.enabled || !popup.title) return;
    if (!shouldDisplayPopup(popup.frequency, versionKey)) return;

    const delay = Math.min(10000, Math.max(0, Number(popup.delay_ms) || 0));
    const timer = window.setTimeout(() => {
      setIsOpen(true);
      markPopupSeen(popup.frequency, versionKey);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [popup, versionKey]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (!isOpen || !popup || !popup.enabled) return null;

  const hasCta = Boolean(popup.cta_label?.trim() && popup.cta_url?.trim());
  const isExternalCta = Boolean(popup.cta_url && /^https?:\/\//i.test(popup.cta_url));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="startup-popup-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={() => setIsOpen(false)}
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Close announcement"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-md transition hover:scale-105 hover:bg-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {popup.image_url ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={popup.image_url}
              alt={popup.title}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="h-2 w-full bg-gradient-to-r from-[#042d1f] via-[#059669] to-[#f59e0b]" />
        )}

        <div className="space-y-3.5 p-6 text-center">
          {popup.badge && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
              <Sparkles className="h-3 w-3" />
              {popup.badge}
            </span>
          )}

          <h2
            id="startup-popup-title"
            className="text-xl sm:text-2xl font-black tracking-tight text-slate-900"
          >
            {popup.title}
          </h2>

          {popup.message && (
            <p className="text-sm leading-relaxed text-slate-600">{popup.message}</p>
          )}

          <div className="space-y-2 pt-2">
            {hasCta &&
              (isExternalCta ? (
                <a
                  href={popup.cta_url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#059669] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#047857]"
                >
                  {popup.cta_label}
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <Link
                  href={popup.cta_url}
                  onClick={() => setIsOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#059669] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#047857]"
                >
                  {popup.cta_label}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full py-2 text-xs font-bold text-slate-500 transition hover:text-slate-800 cursor-pointer"
            >
              Maybe later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
