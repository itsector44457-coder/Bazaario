'use client';

import React from 'react';
import Image from 'next/image';
import { Crown, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '@/lib/store/authStore';

interface UserProfileCardProps {
  name?: string;
  phone?: string;
  avatarUrl?: string;
  tier?: string;
  className?: string;
}

export default function UserProfileCard({
  name,
  phone,
  avatarUrl,
  tier = 'Bazaario Gold',
  className = '',
}: UserProfileCardProps) {
  const user = useAuthStore((s) => s.user);
  const displayName = name || user?.name || 'Bazaario Shopper';
  const displayPhone = phone || (user?.phone ? `+91 ${user.phone}` : user?.email || 'Local Member');
  const displayAvatar = avatarUrl || user?.avatar_url || '';

  return (
    <div className={`w-full bg-white rounded-3xl border border-gray-100 p-6 text-center shadow-2xs select-none ${className}`}>
      <div className="relative w-18 h-18 mx-auto mb-3">
        <div className="absolute -inset-1 rounded-full bg-linear-to-tr from-emerald-500 via-teal-400 to-amber-400 p-0.5">
          <div className="w-full h-full rounded-full bg-emerald-50 overflow-hidden relative flex items-center justify-center">
            {displayAvatar ? (
              <Image src={displayAvatar} alt={displayName} fill className="object-cover" />
            ) : (
              <UserIcon className="w-7 h-7 text-[#059669]" />
            )}
          </div>
        </div>
      </div>

      <h3 className="text-sm font-extrabold text-gray-950 tracking-tight">{displayName}</h3>
      <p className="text-xs text-gray-400 mt-0.5 font-medium">{displayPhone}</p>

      <div className="mt-3 inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200/60 text-amber-800 text-[10px] font-extrabold px-2.5 py-1 rounded-full">
        <Crown className="w-3 h-3 text-amber-600 fill-current" />
        <span>{tier}</span>
      </div>
    </div>
  );
}
