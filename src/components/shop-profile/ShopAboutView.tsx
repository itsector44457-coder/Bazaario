
'use client';

import React from 'react';
import Image from 'next/image';
import {
  ShieldCheck,
  Clock3,
  Award,
  MapPin,
  Store,
  ArrowUpRight,
  BadgeCheck,
  Zap,
} from 'lucide-react';

interface ShopAboutViewProps {
  shopName?: string;
  description?: string;
  location?: string;
  highlights?: {
    title: string;
    description: string;
    icon?: 'shield' | 'clock' | 'award';
  }[];
  photos?: {
    src: string;
    alt: string;
    label?: string;
  }[];
}

const defaultHighlights = [
  {
    title: '100% Genuine Products',
    description: 'Authentic products with valid warranty and GST invoices.',
    icon: 'shield' as const,
  },
  {
    title: 'Express Delivery',
    description: 'Quick and reliable delivery across nearby locations.',
    icon: 'clock' as const,
  },
  {
    title: 'Trusted Local Store',
    description: 'Quality service and support from your neighbourhood store.',
    icon: 'award' as const,
  },
];

const defaultPhotos = [
  {
    src: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=900&q=85',
    alt: 'Electronics store display',
    label: 'Store Interior',
  },
  {
    src: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=85',
    alt: 'Smartphone display',
    label: 'Products',
  },
  {
    src: 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=900&q=85',
    alt: 'Electronic devices',
    label: 'Collection',
  },
];

const iconMap = {
  shield: ShieldCheck,
  clock: Clock3,
  award: Award,
};

export default function ShopAboutView({
  shopName = 'Sharma Electronics',
  description = "Founded in 2018 in the heart of Lokhandwala Market, Sharma Electronics has been Andheri's destination for genuine consumer electronics, premium audio gear, smart wearables, and mobile accessories. We believe in transparent pricing, reliable products, and helpful after-sales support.",
  location = 'Lokhandwala Market, Andheri West',
  highlights = defaultHighlights,
  photos = defaultPhotos,
}: ShopAboutViewProps) {
  return (
    <div className="w-full space-y-6">

      {/* About Section */}
      <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">

        {/* Section Header */}
        <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-5 sm:px-7">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Store className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold tracking-tight text-gray-950 sm:text-lg">
              About {shopName}
            </h3>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              <span>{location}</span>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:flex">
            <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-[11px] font-semibold text-emerald-700">
              Local Business
            </span>
          </div>
        </div>

        {/* Description */}
        <div className="px-5 py-6 sm:px-7">
          <div className="max-w-4xl">
            <p className="text-sm leading-7 text-gray-600">
              {description}
            </p>
          </div>

          {/* Trust Strip */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">
                  Quality First
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  Customer-focused service
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                <Zap className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">
                  Quick Service
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  Convenient local shopping
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                <Award className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">
                  Customer Support
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  Helpful after-sales assistance
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
              Our Promise
            </p>
            <h3 className="mt-1 text-lg font-bold text-gray-950">
              Why shop with us?
            </h3>
          </div>
          <span className="text-xs text-gray-400">
            What makes us different
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {highlights.map((item, index) => {
            const Icon = iconMap[item.icon || 'shield'];

            return (
              <div
                key={`${item.title}-${index}`}
                className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-100 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>

                  <span className="text-xs font-bold text-gray-200">
                    0{index + 1}
                  </span>
                </div>

                <h4 className="mt-4 text-sm font-bold text-gray-900">
                  {item.title}
                </h4>

                <p className="mt-1.5 text-xs leading-5 text-gray-500">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Store Gallery */}
      <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
              Take a look around
            </p>
            <h3 className="mt-1 text-lg font-bold text-gray-950">
              Store Gallery
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              A glimpse of our store and collection
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-gray-500">
            <ArrowUpRight className="h-5 w-5" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, index) => (
            <div
              key={`${photo.src}-${index}`}
              className={`group relative overflow-hidden rounded-2xl border border-gray-100 bg-gray-100 ${
                index === 0 ? 'col-span-2 h-48 sm:col-span-1 sm:h-52' : 'h-48 sm:h-52'
              }`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(max-width: 640px) 50vw, 33vw"
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-100" />

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3.5">
                <div>
                  <p className="text-xs font-bold text-white">
                    {photo.label || `Store Photo ${index + 1}`}
                  </p>
                  <p className="mt-0.5 text-[10px] text-white/70">
                    {shopName}
                  </p>
                </div>

                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur-md transition-transform group-hover:rotate-45">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
