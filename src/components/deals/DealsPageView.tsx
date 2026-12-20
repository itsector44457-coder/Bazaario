'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeals } from '@/lib/hooks/useProducts';
import { useCategories } from '@/lib/hooks/useCategories';
import { usePublicStorefront } from '@/lib/hooks/useStorefront';
import { useToggleWishlist, useWishlist } from '@/lib/hooks/useWishlist';
import { useAuthStore } from '@/lib/store/authStore';
import {
  Zap,
  ShoppingCart,
  Heart,
  Star,
  Package,
  SlidersHorizontal,
  ChevronRight,
  Tag,
  Store,
  MapPin,
  X,
  Check,
  ArrowRight,
  Flame,
  Timer,
} from 'lucide-react';
import type { CartDrawerItem } from '@/components/modals/CartDrawer';

// ─── Types ──────────────────────────────────────────────────────────────────

interface Deal {
  id: string;
  name: string;
  storeName?: string;
  storeId: string;
  storeDistance?: string;
  price: number;
  originalPrice?: number;
  discountPercentage: number;
  category?: string;
  rating?: number;
  reviewsCount?: number;
  image?: string;
  tag?: string;
  expiresInMinutes?: number;
  inStock: boolean;
  stockLeft?: number;
}

const CATEGORIES = ['All', 'Grocery', 'Electronics', 'Fashion', 'Home', 'Health'];

const SORT_OPTIONS = [
  { value: 'discount', label: 'Highest Discount' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'expiry', label: 'Ending Soon' },
  { value: 'rating', label: 'Top Rated' },
];

// ─── Countdown hook ───────────────────────────────────────────────────────────

function useCountdown(totalMinutes: number) {
  const [secondsLeft, setSecondsLeft] = useState(() => totalMinutes * 60);

  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const h = Math.floor(secondsLeft / 3600);
  const m = Math.floor((secondsLeft % 3600) / 60);
  const s = secondsLeft % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return { h: pad(h), m: pad(m), s: pad(s), isUrgent: secondsLeft < 3600 };
}

// ─── Deal Card countdown ──────────────────────────────────────────────────────

function MiniCountdown({ minutes }: { minutes: number }) {
  const { h, m, s, isUrgent } = useCountdown(minutes);
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
        isUrgent
          ? 'text-rose-700 bg-rose-50 border-rose-200'
          : 'text-amber-700 bg-amber-50 border-amber-200'
      }`}
    >
      <Timer className="w-3 h-3 shrink-0" />
      {h !== '00' ? `${h}h ` : ''}{m}m {s}s
    </span>
  );
}

// ─── Deal Card ────────────────────────────────────────────────────────────────

interface DealCardProps {
  deal: Deal;
  onAddToCart: (item: CartDrawerItem) => void | Promise<void>;
  wishlisted: boolean;
  onToggleWishlist: (id: string) => void;
}

function DealCard({ deal, onAddToCart, wishlisted, onToggleWishlist }: DealCardProps) {
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const handleAdd = async () => {
    setAddError(null);
    try {
      await onAddToCart({
        id: deal.id,
        name: deal.name,
        seller: deal.storeName,
        price: deal.price,
        originalPrice: deal.originalPrice,
        quantity: 1,
        image: deal.image,
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (error) {
      setAddError(error instanceof Error ? error.message : 'Could not add this deal to your cart.');
    }
  };

  const tagColors: Record<string, string> = {
    'Flash Sale': 'bg-rose-500 text-white',
    'Best Seller': 'bg-[#059669] text-white',
    'Almost Gone': 'bg-orange-500 text-white',
    'New': 'bg-sky-500 text-white',
  };

  return (
    <div className="group bg-white rounded-3xl border border-gray-200/80 shadow-2xs hover:shadow-md hover:border-emerald-300/60 transition-all duration-200 overflow-hidden flex flex-col">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        {deal.image ? (
          <Image
            src={deal.image}
            alt={deal.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-300">
            <Package className="h-10 w-10" aria-hidden="true" />
          </div>
        )}

        {/* Discount Badge */}
        <div className="absolute top-3 left-3 bg-[#059669] text-white text-xs font-black px-2.5 py-1 rounded-xl shadow-sm">
          -{deal.discountPercentage}%
        </div>

        {/* Tag Badge */}
        {deal.tag && (
          <div
            className={`absolute top-3 right-12 text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm ${tagColors[deal.tag] ?? 'bg-slate-600 text-white'}`}
          >
            {deal.tag}
          </div>
        )}

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={() => onToggleWishlist(deal.id)}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-110 transition-transform"
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-400'
            }`}
          />
        </button>

        {/* Stock warning */}
        {deal.stockLeft !== undefined && deal.stockLeft <= 5 && (
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
            <span className="text-[10px] font-black text-white">
              Only {deal.stockLeft} left!
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-4 gap-2">
        {/* Store info */}
        {(deal.storeName || deal.storeDistance) && (
          <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-medium">
            {deal.storeName && <Store className="w-3 h-3 shrink-0" />}
            {deal.storeName && <span className="truncate">{deal.storeName}</span>}
            {deal.storeDistance && (
              <>
                <span className="text-gray-300">·</span>
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{deal.storeDistance}</span>
              </>
            )}
          </div>
        )}

        {/* Name */}
        <Link
          href={`/product?id=${deal.id}`}
          className="text-sm font-bold text-gray-900 line-clamp-2 hover:text-[#059669] transition-colors leading-snug"
        >
          {deal.name}
        </Link>

        {/* Rating */}
        {deal.rating !== undefined && (
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-3 h-3 ${
                  star <= Math.round(deal.rating ?? 0)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-gray-200 fill-gray-200'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] text-gray-500 font-medium">
            {deal.rating.toFixed(1)}
            {deal.reviewsCount !== undefined && ` (${deal.reviewsCount.toLocaleString()})`}
          </span>
        </div>
        )}

        {/* Price Row */}
        <div className="flex items-baseline gap-2 mt-auto pt-1">
          <span className="text-base font-black text-gray-900">
            ₹{deal.price.toLocaleString()}
          </span>
          {deal.originalPrice !== undefined && deal.originalPrice > deal.price && (
            <>
              <span className="text-xs text-gray-400 line-through font-medium">
                ₹{deal.originalPrice.toLocaleString()}
              </span>
              <span className="ml-auto text-xs font-black text-[#059669]">
                Save ₹{(deal.originalPrice - deal.price).toLocaleString()}
              </span>
            </>
          )}
        </div>

        {/* Countdown */}
        {deal.expiresInMinutes !== undefined && deal.expiresInMinutes > 0 && (
          <MiniCountdown key={`${deal.id}-${deal.expiresInMinutes}`} minutes={deal.expiresInMinutes} />
        )}

        {/* Add to Cart */}
        <button
          type="button"
          onClick={handleAdd}
          className={`mt-1 w-full py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.97] ${
            added
              ? 'bg-[#059669] text-white'
              : 'bg-[#059669] hover:bg-[#047857] text-white'
          }`}
        >
          {added ? (
            <>
              <Check className="w-4 h-4 stroke-[2.5]" />
              Added to Cart
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4 stroke-[2]" />
              Add to Cart
            </>
          )}
        </button>
        {addError && <p className="text-xs text-rose-600" role="alert">{addError}</p>}
      </div>
    </div>
  );
}

// ─── Main View ────────────────────────────────────────────────────────────────

interface DealsPageViewProps {
  onAddToCart: (item: CartDrawerItem) => void | Promise<void>;
}

export default function DealsPageView({ onAddToCart }: DealsPageViewProps) {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState('All');
  const [sortBy, setSortBy] = useState('discount');
  const [showFilters, setShowFilters] = useState(false);
  const [minDiscount, setMinDiscount] = useState(0);
  const [maxDistance, setMaxDistance] = useState<number | undefined>();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: apiCategories } = useCategories();
  const { data: storefront } = usePublicStorefront();
  const dealsConfig = storefront?.deals_config;
  const categoryPills = useMemo(() => {
    if (apiCategories && apiCategories.length > 0) {
      return [
        { key: 'All', label: 'All' },
        ...apiCategories.map((c) => ({ key: c.slug || c.name.toLowerCase(), label: c.name })),
      ];
    }
    return CATEGORIES.map((c) => ({ key: c, label: c }));
  }, [apiCategories]);
  const {
    data: liveDeals,
    isLoading,
    isError,
    error,
    refetch,
  } = useDeals({
    limit: 30,
    category: activeCategory === 'All' ? undefined : activeCategory.toLowerCase(),
  });
  const { data: wishlistData } = useWishlist();
  const toggleWishlistMutation = useToggleWishlist();

  const wishlist = useMemo(() => new Set((wishlistData ?? []).map((product) => product.id)), [wishlistData]);

  const dealsList: Deal[] = useMemo(() => {
    return (liveDeals ?? []).map((p) => {
      const originalPrice = p.original_price ? Number(p.original_price) : undefined;
      const discount =
        Number(p.discount_percentage) ||
        (originalPrice && originalPrice > p.price
          ? Math.round(((originalPrice - p.price) / originalPrice) * 100)
          : 0);
      return {
        id: p.id,
        name: p.name,
        storeName: p.shop_name || undefined,
        storeId: p.shop_id,
        storeDistance: p.store_distance || undefined,
        price: Number(p.price),
        originalPrice,
        discountPercentage: discount,
        category: p.category_slug || p.category_name || undefined,
        rating: Number(p.rating) > 0 ? Number(p.rating) : undefined,
        reviewsCount: Number(p.reviews_count) > 0 ? Number(p.reviews_count) : undefined,
        image: p.images?.[0] || undefined,
        tag: p.tag || undefined,
        expiresInMinutes:
          p.expires_in_minutes === null || p.expires_in_minutes === undefined
            ? undefined
            : Number(p.expires_in_minutes),
        inStock: p.in_stock,
        stockLeft: p.stock_count <= 5 ? Number(p.stock_count) : undefined,
      };
    });
  }, [liveDeals]);

  const toggleWishlist = (id: string) => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    toggleWishlistMutation.mutate(id);
  };

  // Filter
  const filtered = dealsList.filter(
    (deal) => {
      const categoryMatch =
        activeCategory === 'All' ||
        deal.category?.toLowerCase() === activeCategory.toLowerCase();
      const distance = Number.parseFloat(deal.storeDistance ?? '');
      const distanceMatch = maxDistance === undefined || (Number.isFinite(distance) && distance <= maxDistance);
      return categoryMatch && deal.discountPercentage >= minDiscount && distanceMatch;
    }
  );

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'discount':
        return b.discountPercentage - a.discountPercentage;
      case 'price-asc':
        return a.price - b.price;
      case 'price-desc':
        return b.price - a.price;
      case 'expiry':
        return (a.expiresInMinutes ?? Number.POSITIVE_INFINITY) -
          (b.expiresInMinutes ?? Number.POSITIVE_INFINITY);
      case 'rating':
        return (b.rating ?? 0) - (a.rating ?? 0);
      default:
        return 0;
    }
  });

  // Top 3 flash deals (expiring soonest & tagged Flash Sale)
  const flashDeals = dealsList
    .filter((d) => d.tag === 'Flash Sale' || d.tag === 'Hot Deal')
    .sort((a, b) => (a.expiresInMinutes ?? Number.POSITIVE_INFINITY) - (b.expiresInMinutes ?? Number.POSITIVE_INFINITY))
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800" role="alert">
          <p className="font-bold">Deals could not be loaded</p>
          <p className="mt-1">{error instanceof Error ? error.message : 'Please try again in a moment.'}</p>
          <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">
            Try again
          </button>
        </div>
      )}

      {/* ── Hero Banner ──────────────────────────────────────────────────────── */}
      <section className="relative bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#047857] rounded-3xl overflow-hidden px-6 sm:px-10 py-10 sm:py-14 text-white shadow-xl">
        {/* Decorative blobs */}
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-10 w-56 h-56 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Zap className="w-6 h-6 fill-amber-400 text-amber-400" />
              <span className="text-amber-400 text-sm font-black tracking-wide uppercase">
                {dealsConfig?.badge || 'Local shop offers'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight">
              {dealsConfig?.title || (
                <>
                  Deals of
                  <br />
                  <span className="text-amber-400">the Day</span>
                </>
              )}
            </h1>
            <p className="text-emerald-200 text-sm sm:text-base font-medium max-w-sm">
              {dealsConfig?.subtitle ||
                'Current discounts listed by local shops, with live product prices and availability.'}
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-200">Deals found</p>
            <p className="mt-1 text-2xl font-black">{liveDeals?.length ?? '—'}</p>
          </div>
        </div>
      </section>

      {/* ── Flash Deals Strip ─────────────────────────────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-rose-500 fill-rose-500" />
            <h2 className="text-lg font-black text-gray-900">Flash Deals</h2>
            {flashDeals.length > 0 && (
              <span className="text-xs text-rose-600 bg-rose-50 border border-rose-200 font-bold px-2 py-0.5 rounded-full">
                Limited-time offers
              </span>
            )}
          </div>
          <Link
            href="/search?q=deals"
            className="text-xs font-black text-[#059669] hover:text-[#047857] flex items-center gap-1 transition"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Loading deals">
            {[1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-gray-100" />)}
          </div>
        ) : flashDeals.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {flashDeals.map((deal) => (
            <Link
              key={deal.id}
              href={`/product?id=${encodeURIComponent(deal.id)}`}
              className="flex items-center gap-4 bg-white rounded-2xl border border-rose-100 p-4 hover:border-rose-300 hover:shadow-sm transition group cursor-pointer"
            >
              <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-gray-100">
                {deal.image ? (
                  <Image
                    src={deal.image}
                    alt={deal.name}
                    fill
                    sizes="80px"
                    className="object-cover group-hover:scale-105 transition"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-gray-300">
                    <Package className="h-7 w-7" aria-hidden="true" />
                  </div>
                )}
                <div className="absolute bottom-0 inset-x-0 bg-rose-500 text-white text-[10px] font-black text-center py-0.5">
                  -{deal.discountPercentage}%
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-gray-900 line-clamp-2 leading-snug">
                  {deal.name}
                </p>
                {deal.storeName && <p className="text-[11px] text-gray-400 mt-0.5 font-medium">{deal.storeName}</p>}
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-sm font-black text-gray-900">₹{deal.price.toLocaleString()}</span>
                  {deal.originalPrice !== undefined && (
                    <span className="text-[11px] text-gray-400 line-through">₹{deal.originalPrice.toLocaleString()}</span>
                  )}
                </div>
                {deal.expiresInMinutes !== undefined && deal.expiresInMinutes > 0 && (
                  <MiniCountdown key={`${deal.id}-${deal.expiresInMinutes}`} minutes={deal.expiresInMinutes} />
                )}
              </div>
            </Link>
          ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-8 text-center text-sm text-gray-500">
            No limited-time offers are available right now.
          </p>
        )}
      </section>

      {/* ── Filter + Sort Bar ─────────────────────────────────────────────────── */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          {/* Category Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <Tag className="w-4 h-4 text-gray-400 shrink-0" />
            {categoryPills.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  activeCategory === cat.key
                    ? 'bg-[#059669] text-white shadow-sm'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-[#059669]/50 hover:text-[#059669]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Sort + Filter */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters
            </button>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="appearance-none px-3.5 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 outline-none hover:bg-gray-50 cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter Panel (expandable) */}
        {showFilters && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-6 flex flex-wrap gap-6">
            <div>
              <p className="text-xs font-black text-gray-700 mb-2">Discount</p>
              <div className="flex gap-2">
                {['10%+', '20%+', '30%+', '40%+'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      const threshold = Number.parseInt(d, 10);
                      setMinDiscount((current) => current === threshold ? 0 : threshold);
                    }}
                    className={`px-3 py-1 rounded-full border text-xs font-bold transition ${
                      minDiscount === Number.parseInt(d, 10)
                        ? 'border-[#059669] bg-emerald-50 text-[#059669]'
                        : 'border-gray-200 text-gray-700 hover:border-[#059669] hover:text-[#059669]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-black text-gray-700 mb-2">Distance</p>
              <div className="flex gap-2">
                {['< 1 km', '< 2 km', '< 5 km'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      const distance = Number.parseInt(d.match(/\d+/)?.[0] ?? '', 10);
                      setMaxDistance((current) => current === distance ? undefined : distance);
                    }}
                    className={`px-3 py-1 rounded-full border text-xs font-bold transition ${
                      maxDistance === Number.parseInt(d.match(/\d+/)?.[0] ?? '', 10)
                        ? 'border-[#059669] bg-emerald-50 text-[#059669]'
                        : 'border-gray-200 text-gray-700 hover:border-[#059669] hover:text-[#059669]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            {(minDiscount > 0 || maxDistance !== undefined) && (
              <button
                type="button"
                onClick={() => {
                  setMinDiscount(0);
                  setMaxDistance(undefined);
                }}
                className="self-end text-xs font-bold text-[#059669] hover:underline"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters(false)}
              className="ml-auto self-start p-1 text-gray-400 hover:text-gray-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Result count */}
        <div className="flex items-center justify-between mb-5">
          <p className="text-sm text-gray-500 font-medium">
            <span className="font-black text-gray-900">{sorted.length}</span> deals
            {activeCategory !== 'All' ? ` in ${activeCategory}` : ' today'}
          </p>
        </div>

        {/* ── Deals Grid ─────────────────────────────────────────────────────── */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" aria-label="Loading deals">
            {[1, 2, 3, 4].map((item) => <div key={item} className="h-80 animate-pulse rounded-3xl bg-gray-100" />)}
          </div>
        ) : sorted.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {sorted.map((deal) => (
              <DealCard
                key={deal.id}
                deal={deal}
                onAddToCart={onAddToCart}
                wishlisted={wishlist.has(deal.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center text-gray-400">
            <Zap className="w-12 h-12 mb-3 opacity-30" />
            <p className="text-base font-bold">No deals match these filters.</p>
            <p className="text-sm mt-1">Try another category or clear your filters.</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setMinDiscount(0);
                setMaxDistance(undefined);
              }}
              className="mt-4 px-5 py-2 rounded-xl bg-[#059669] text-white text-sm font-bold hover:bg-[#047857] transition"
            >
              Show All Deals
            </button>
          </div>
        )}
      </section>

      {/* ── Bottom CTA ───────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-amber-50 to-amber-100/50 border border-amber-200/60 rounded-3xl p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="text-xl font-black text-gray-900">Have a local shop?</h3>
          <p className="text-sm text-gray-600 mt-1 max-w-xs">
            List your deals on Bazaario and reach thousands of nearby shoppers daily.
          </p>
        </div>
        <Link
          href="/seller-registration"
          className="inline-flex items-center gap-2 bg-[#059669] hover:bg-[#047857] text-white font-bold text-sm px-6 py-3 rounded-2xl transition shadow-sm shrink-0"
        >
          Register your shop
          <ChevronRight className="w-4 h-4" />
        </Link>
      </section>
    </div>
  );
}
