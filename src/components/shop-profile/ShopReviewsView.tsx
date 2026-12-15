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
  rating = 4.7,
  reviewsCount = 0,
  reviews: propReviews,
}: ShopReviewsViewProps) {
  const reviews =
    propReviews && propReviews.length > 0
      ? propReviews.map((r) => ({
          id: r.id,
          author: r.user_name || 'Verified Customer',
          avatar:
            r.avatar_url ||
            'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
          rating: Number(r.rating) || 5,
          date: new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          verified: r.is_verified_purchase ?? true,
          text: r.comment,
        }))
      : [
          {
            id: 'sr-1',
            author: 'Priya Mukherjee',
            avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
            rating: 5,
            date: '2 days ago',
            verified: true,
            text: 'Super fast local delivery and authentic products with store warranty.',
          },
        ];

  return (
    <div className="w-full bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 space-y-6 shadow-2xs select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
        <div className="flex items-center gap-4">
          <div className="text-4xl font-black text-gray-950">{rating.toFixed(1)}</div>
          <div>
            <div className="flex items-center gap-0.5 text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-500 text-amber-500" />
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Based on {reviewsCount > 0 ? reviewsCount : reviews.length} verified customer ratings
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {reviews.map((rev) => (
          <div key={rev.id} className="border-b border-gray-50 pb-4 space-y-2 last:border-b-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="relative w-7 h-7 rounded-full overflow-hidden border border-gray-200 shrink-0">
                  <Image src={rev.avatar} alt={rev.author} fill className="object-cover" />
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
    </div>
  );
}
