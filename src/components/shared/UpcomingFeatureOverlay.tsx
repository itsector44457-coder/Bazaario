import React from 'react';
import { Clock3 } from 'lucide-react';

interface UpcomingFeatureOverlayProps {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export default function UpcomingFeatureOverlay({
  children,
  className = '',
  contentClassName = '',
}: UpcomingFeatureOverlayProps) {
  return (
    <div className={`relative isolate ${className}`}>
      <div
        aria-hidden="true"
        inert
        className={`h-full w-full select-none blur-[4px] ${contentClassName}`}
      >
        {children}
      </div>
      <div
        role="status"
        aria-label="Upcoming"
        className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/10 px-4 backdrop-blur-[2px]"
      >
        <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/80 bg-white/95 px-6 py-4 text-slate-900 shadow-xl shadow-slate-950/15">
          <Clock3 aria-hidden="true" className="h-5 w-5 text-emerald-700" />
          <span className="text-sm font-extrabold uppercase tracking-[0.16em]">Upcoming</span>
        </div>
      </div>
    </div>
  );
}
