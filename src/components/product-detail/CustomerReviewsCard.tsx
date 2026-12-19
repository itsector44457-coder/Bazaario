'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Star, CheckCircle2 } from 'lucide-react';
import { useAddProductReview } from '@/lib/hooks/useProducts';
import { useAuthStore } from '@/lib/store/authStore';

export interface ReviewItem {
  id: string;
  author: string;
  avatar?: string;
  verified: boolean;
  rating: number;
  comment: string;
}

interface CustomerReviewsCardProps {
  productId?: string;
  averageRating?: number;
  totalRatingsCount?: number;
  reviews?: ReviewItem[];
  onWriteReview?: () => void;
  className?: string;
}

export default function CustomerReviewsCard({
  productId,
  averageRating,
  totalRatingsCount,
  reviews = [],
  onWriteReview,
  className = '',
}: CustomerReviewsCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [ratingVal, setRatingVal] = useState(5);
  const [statusMsg, setStatusMsg] = useState('');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addReview = useAddProductReview(productId || '');

  const computedAverage =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : null;
  const displayRating =
    typeof averageRating === 'number' && averageRating > 0
      ? averageRating
      : computedAverage;
  const ratingsCount = totalRatingsCount ?? reviews.length;

  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => Math.round(r.rating) === star).length,
  }));
  const maxCount = Math.max(1, ...distribution.map((d) => d.count));

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !isAuthenticated) {
      setStatusMsg('Please sign in first to submit a verified review.');
      return;
    }
    try {
      await addReview.mutateAsync({ rating: ratingVal, comment: reviewText.trim() });
      setStatusMsg('Thank you! Your review has been published.');
      setReviewText('');
      setTimeout(() => {
        setIsModalOpen(false);
        setStatusMsg('');
      }, 1000);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to post review.');
    }
  };

  return (
    <div
      className={`w-full bg-white rounded-3xl border border-gray-100 p-6 space-y-5 shadow-2xs select-none ${className}`}
    >
      {/* 1. Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-gray-950 text-base">Customer reviews</h3>
        <button
          type="button"
          onClick={() => {
            if (onWriteReview) onWriteReview();
            else setIsModalOpen(true);
          }}
          className="text-xs font-bold text-[#059669] hover:underline cursor-pointer"
        >
          Write a review
        </button>
      </div>

      {displayRating === null ? (
        <div className="py-6 text-center space-y-1.5 border-t border-gray-50">
          <Star className="w-8 h-8 text-gray-200 mx-auto" />
          <p className="text-sm font-bold text-gray-800">No reviews yet</p>
          <p className="text-xs text-gray-400">
            Ratings from verified buyers of this product will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* 2. Rating Score & Breakdown Bars */}
          <div className="flex items-center gap-6">
            <div className="space-y-1">
              <div className="text-3xl sm:text-4xl font-extrabold text-gray-950">
                {displayRating.toFixed(1)}
              </div>
              <div className="flex items-center gap-0.5 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < Math.round(displayRating) ? 'fill-amber-500' : 'text-gray-200'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-gray-400 font-medium pt-0.5">
                {ratingsCount} rating{ratingsCount === 1 ? '' : 's'}
              </p>
            </div>

            {/* Breakdown bars */}
            <div className="flex-1 space-y-1.5 text-xs text-gray-500">
              {distribution.map(({ star, count }) => (
                <div key={star} className="flex items-center gap-2">
                  <span className="w-3 text-right font-medium">{star}</span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#059669] rounded-full"
                      style={{ width: `${(count / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Review Items */}
          <div className="space-y-4 pt-2">
            {reviews.length === 0 ? (
              <p className="text-xs text-gray-400 font-medium border-t border-gray-50 pt-3">
                Written reviews will appear here once buyers start sharing their experience.
              </p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="space-y-1.5 border-t border-gray-50 pt-3">
                  <div className="flex items-center gap-2">
                    <div className="relative w-6 h-6 rounded-full overflow-hidden shrink-0 border border-gray-200 bg-emerald-50 flex items-center justify-center">
                      {rev.avatar ? (
                        <Image src={rev.avatar} alt={rev.author} fill className="object-cover" />
                      ) : (
                        <span className="text-[9px] font-black text-[#064e3b]">
                          {rev.author.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-gray-900">{rev.author}</span>
                    {rev.verified && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669]">
                        <CheckCircle2 className="w-3 h-3 text-[#059669]" />
                        <span>Verified buyer</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 text-amber-500">
                    {[...Array(Math.max(0, Math.min(5, Math.round(rev.rating))))].map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-amber-500 text-amber-500" />
                    ))}
                  </div>

                  <p className="text-xs text-gray-600 leading-relaxed font-normal">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Write Review Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 text-sm">Write a Local Review</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-xs text-gray-400 hover:text-gray-900 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingVal(star)}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= ratingVal ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              {statusMsg && (
                <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 p-2 rounded-lg">
                  {statusMsg}
                </p>
              )}
              <textarea
                required
                rows={4}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience with delivery time, product quality, and shop support..."
                className="w-full text-xs p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={addReview.isPending}
                className="w-full bg-[#059669] hover:bg-[#047857] text-white py-2.5 rounded-xl font-bold text-xs shadow-xs disabled:opacity-60"
              >
                {addReview.isPending ? 'Posting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
