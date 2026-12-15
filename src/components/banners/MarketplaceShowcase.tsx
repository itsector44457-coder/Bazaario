'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Heart, ShieldCheck, ShoppingBag, Sparkles, Star, Truck } from 'lucide-react';

interface ShowcaseProduct {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  image: string;
  badge: string;
  badgeClass: string;
  category: string;
  categoryKey: 'fashion' | 'electronics' | 'home';
}

const PRODUCTS: ShowcaseProduct[] = [
  {
    id: 'p1',
    name: 'Silk Kurta Set',
    price: 1899,
    originalPrice: 2799,
    rating: 4.8,
    reviews: 312,
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=500&q=80',
    badge: 'Bestseller',
    badgeClass: 'bg-amber-100 text-amber-800',
    category: 'Fashion',
    categoryKey: 'fashion',
  },
  {
    id: 'p2',
    name: 'Earbuds Pro X',
    price: 3499,
    originalPrice: 5999,
    rating: 4.9,
    reviews: 847,
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=500&q=80',
    badge: '42% off',
    badgeClass: 'bg-sky-100 text-sky-800',
    category: 'Electronics',
    categoryKey: 'electronics',
  },
  {
    id: 'p3',
    name: 'Macrame Wall Art',
    price: 899,
    originalPrice: 1299,
    rating: 4.7,
    reviews: 189,
    image: 'https://images.unsplash.com/photo-1617791160505-6f00504e3519?auto=format&fit=crop&w=500&q=80',
    badge: 'Handmade',
    badgeClass: 'bg-rose-100 text-rose-800',
    category: 'Home decor',
    categoryKey: 'home',
  },
  {
    id: 'p4',
    name: 'Classic Everyday Watch',
    price: 8999,
    originalPrice: 12999,
    rating: 4.9,
    reviews: 1024,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=500&q=80',
    badge: 'Top rated',
    badgeClass: 'bg-violet-100 text-violet-800',
    category: 'Electronics',
    categoryKey: 'electronics',
  },
  {
    id: 'p5',
    name: 'Linen Shirt - Sage',
    price: 1299,
    originalPrice: 1799,
    rating: 4.8,
    reviews: 421,
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=500&q=80',
    badge: 'New arrival',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    category: 'Fashion',
    categoryKey: 'fashion',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'All picks' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'home', label: 'Home' },
] as const;

interface MarketplaceShowcaseProps {
  onExplore?: () => void;
  className?: string;
}

function ProductCard({ product }: { product: ShowcaseProduct }) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const discount = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);

  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-950/10">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold ${product.badgeClass}`}>
          {product.badge}
        </span>
        <button
          type="button"
          onClick={() => setIsWishlisted((current) => !current)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={isWishlisted}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-500 shadow-sm backdrop-blur transition hover:text-rose-500"
        >
          <Heart size={17} className={isWishlisted ? 'fill-rose-500 text-rose-500' : ''} />
        </button>
      </div>

      <div className="p-3.5 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            {product.category}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-700">
            <Star size={13} className="fill-amber-400 text-amber-400" />
            {product.rating}
            <span className="font-normal text-slate-400">({product.reviews})</span>
          </span>
        </div>
        <h3 className="truncate text-sm font-bold text-slate-900">{product.name}</h3>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-base font-extrabold text-slate-950">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            <span className="ml-1.5 text-xs text-slate-400 line-through">
              ₹{product.originalPrice.toLocaleString('en-IN')}
            </span>
          </div>
          <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
            {discount}% off
          </span>
        </div>
      </div>
    </article>
  );
}

export default function MarketplaceShowcase({ onExplore, className = '' }: MarketplaceShowcaseProps) {
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]['id']>('all');
  const filteredProducts =
    activeCategory === 'all'
      ? PRODUCTS
      : PRODUCTS.filter((product) => product.categoryKey === activeCategory);

  return (
    <section
      aria-label="Marketplace highlights"
      className={`overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 px-5 py-8 text-white sm:px-8 sm:py-10 lg:flex lg:items-end lg:justify-between lg:gap-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-28 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
            <Sparkles size={13} />
            The Bazaario edit
          </span>
          <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            Your marketplace,
            <span className="block bg-gradient-to-r from-emerald-300 to-sky-300 bg-clip-text text-transparent">
              made local.
            </span>
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
            Discover standout finds from neighborhood shops and bring more of your city home.
          </p>
        </div>

        <Link
          href="/search"
          onClick={onExplore}
          className="relative mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-400 lg:mt-0"
        >
          <ShoppingBag size={17} />
          Explore the marketplace
          <ArrowRight size={17} />
        </Link>
      </div>

      <div className="p-4 sm:p-6 lg:p-7">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Handpicked for you</p>
            <h3 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950">Find something you love</h3>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(category.id)}
                  aria-pressed={isActive}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800'
                  }`}
                >
                  {category.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-600" />
              Shop with confidence
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck size={15} className="text-emerald-600" />
              Local delivery options
            </span>
          </div>
          <Link
            href="/search"
            onClick={onExplore}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 transition hover:text-emerald-900"
          >
            Browse all products
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
