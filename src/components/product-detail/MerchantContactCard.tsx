'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  MessageSquare,
  Phone,
  Navigation,
} from 'lucide-react';

interface MerchantContactCardProps {
  storeName?: string;
  location?: string;
  openUntil?: string;
  rating?: number;
  phone?: string;
  image?: string;
  onChatWithSeller?: () => void;
  onWhatsApp?: () => void;
  onCall?: () => void;
  onGetDirections?: () => void;
  className?: string;
}

export default function MerchantContactCard({
  storeName,
  location,
  openUntil,
  rating,
  phone,
  image,
  onChatWithSeller,
  onWhatsApp,
  onCall,
  onGetDirections,
  className = '',
}: MerchantContactCardProps) {
  const router = useRouter();

  const telHref = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : undefined;
  const waHref = phone ? `https://wa.me/${phone.replace(/\D/g, '')}` : undefined;
  const mapsHref = location
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
    : undefined;

  return (
    <div
      className={`w-full bg-white rounded-3xl border border-gray-100 p-5 space-y-4 shadow-2xs select-none ${className}`}
    >
      {/* 1. Header: Store photo & details */}
      <div className="flex items-start gap-3">
        <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-gray-200 shrink-0 bg-[#edf5f0] flex items-center justify-center">
          {image ? (
            <Image src={image} alt={storeName || 'Seller shop'} fill className="object-cover" />
          ) : (
            <span className="text-xs font-black text-[#064e3b]">BZ</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-gray-950 text-base truncate">
            {storeName || 'Bazaario seller'}
          </h3>
          {location && <p className="text-xs text-gray-500 truncate">{location}</p>}
          {openUntil && (
            <div className="flex items-center gap-1.5 text-xs text-[#059669] font-semibold mt-0.5">
              <span className="w-2 h-2 rounded-full bg-[#059669]" />
              <span>{openUntil}</span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Rating row (only when the shop has one) */}
      {typeof rating === 'number' && rating > 0 && (
        <div className="bg-[#f8faf9] p-2.5 rounded-2xl text-center">
          <p className="text-sm font-extrabold text-gray-900">{rating.toFixed(1)}★</p>
          <p className="text-[11px] text-gray-500 font-medium">Shop rating</p>
        </div>
      )}

      {/* 3. Contact Actions */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-gray-800">Contact the shop</p>

        {/* Chat with seller */}
        <button
          type="button"
          onClick={onChatWithSeller || (() => router.push('/messages'))}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#084c37] hover:bg-[#063f2e] active:scale-98 text-white font-semibold text-xs transition cursor-pointer shadow-xs"
        >
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            <span>Chat with seller</span>
          </div>
        </button>

        {/* WhatsApp */}
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onWhatsApp}
            className="block w-full text-center py-2 px-3.5 rounded-xl bg-[#e6f4ea] hover:bg-[#d4edd9] text-[#065f46] font-bold text-xs transition cursor-pointer"
          >
            💬 WhatsApp
          </a>
        )}

        {/* Call shop */}
        {telHref && (
          <a
            href={telHref}
            onClick={onCall}
            className="block w-full text-center py-2 px-3.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 font-bold text-xs transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-gray-600" />
              Call {phone}
            </span>
          </a>
        )}

        {/* Get directions */}
        {mapsHref && (
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onGetDirections}
            className="block w-full text-center py-2 px-3.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 font-bold text-xs transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Navigation className="w-3.5 h-3.5 text-emerald-700" />
              Get directions
            </span>
          </a>
        )}
      </div>
    </div>
  );
}
