'use client';

import React from 'react';
import Image from 'next/image';
import { Star, CheckCircle2 } from 'lucide-react';
import type { ProductReview } from '@/lib/api/types';

interface ShopReviewsViewProps {
  rating?: number;
  reviewsCount?: number;
  reviews?: ProductReview[];
}

export default function ShopReviewsView({
  rating = 0,
  reviewsCount = 0,
  reviews: propReviews,
}: ShopReviewsViewProps) {
  const reviews = (propReviews ?? []).map((r) => ({
    id: r.id,
    author: r.user_name || 'Verified Customer',
    avatar: r.avatar_url || '',
    rating: Number(r.rating) || 5,
    date: new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    verified: r.is_verified_purchase ?? false,
    text: r.comment,
  }));

  return (
    <div className="w-full bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 space-y-6 shadow-2xs select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
        <div className="flex items-center gap-4">
          <div className="text-4xl font-black text-gray-950">{rating > 0 ? rating.toFixed(1) : '—'}</div>
          <div>
            <div className="flex items-center gap-0.5 text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${i < Math.round(rating) ? 'fill-amber-500 text-amber-500' : 'text-gray-200'}`}
                />
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Based on {reviewsCount > 0 ? reviewsCount : reviews.length} customer ratings
            </p>
          </div>
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="py-10 text-center text-gray-500">
          <p className="text-sm font-semibold text-gray-700">No reviews yet</p>
          <p className="text-xs text-gray-400 mt-1">Customer reviews will appear here after orders are rated.</p>
        </div>
      ) : (
      <div className="space-y-4">
        {reviews.map((rev) => (
          <div key={rev.id} className="border-b border-gray-50 pb-4 space-y-2 last:border-b-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="relative w-7 h-7 rounded-full overflow-hidden border border-gray-200 shrink-0 bg-emerald-50 flex items-center justify-center text-[10px] font-black text-[#064e3b]">
                  {rev.avatar ? (
                    <Image src={rev.avatar} alt={rev.author} fill className="object-cover" />
                  ) : (
                    rev.author.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-gray-900">{rev.author}</span>
                    {rev.verified && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#059669]">
                        <CheckCircle2 className="w-3 h-3 text-[#059669]" />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-gray-400">{rev.date}</span>
            </div>
            <div className="flex items-center gap-0.5 text-amber-500">
              {[...Array(rev.rating)].map((_, i) => (
                <Star key={i} className="w-3 h-3 fill-amber-500 text-amber-500" />
              ))}
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">{rev.text}</p>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}
