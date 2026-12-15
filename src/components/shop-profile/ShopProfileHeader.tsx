
'use client';

import React, { useState } from 'react';
import Image from 'next/image';

import {
  MapPin,
  CheckCircle2,
  Award,
  MessageSquare,
  Phone,
  Navigation,
  UserPlus,
  Check,
  Star,
  Package,
  Users,
  Clock,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';

interface ShopProfileHeaderProps {
  shopName?: string;
  avatarText?: string;
  isVerified?: boolean;
  isTopRated?: boolean;
  address?: string;
  distance?: string;
  rating?: number;
  reviewsCount?: string;
  productsCount?: number;
  followersCount?: string;
  responseRate?: string;
  coverImage?: string;
  openStatusText?: string;
  onChat?: () => void;
  onWhatsApp?: () => void;
  onCall?: () => void;
  onGetDirections?: () => void;
  onFollowToggle?: (following: boolean) => void;
  initialFollowing?: boolean;
  className?: string;
}

export default function ShopProfileHeader({
  shopName = 'Sharma Electronics',
  avatarText = 'SE',
  isVerified = true,
  isTopRated = true,
  address = 'Shop 14, Lokhandwala Market, Andheri West, Mumbai',
  distance = '1.2 km',
  rating = 4.6,
  reviewsCount = '1.2k reviews',
  productsCount = 185,
  followersCount = '3.4k followers',
  responseRate = '98% response rate',
  coverImage = 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=1600&q=85',
  openStatusText = 'Open · till 9:30 PM',
  onChat,
  onWhatsApp,
  onCall,
  onGetDirections,
  onFollowToggle,
  initialFollowing = false,
  className = '',
}: ShopProfileHeaderProps) {

  const [isFollowing, setIsFollowing] =
    useState(initialFollowing);

  const handleFollow = () => {
    const nextState = !isFollowing;

    setIsFollowing(nextState);
    onFollowToggle?.(nextState);
  };

  return (
    <section
      className={`relative w-full ${className}`}
      aria-label={`${shopName} shop profile`}
    >
      {/* ================================= */}
      {/* 1. PREMIUM COVER IMAGE */}
      {/* ================================= */}

      <div className="
        group relative h-[190px]
        overflow-hidden rounded-2xl
        border border-slate-200
        bg-slate-100 shadow-sm
        sm:h-[260px]
        lg:h-[300px]
        lg:rounded-[28px]
      ">
        <Image
          src={coverImage}
          alt={`${shopName} storefront`}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 1400px"
          className="
            object-cover
            transition-transform duration-1000
            group-hover:scale-[1.03]
          "
        />

        {/* IMAGE OVERLAY */}
        <div className="
          absolute inset-0
          bg-gradient-to-t
          from-slate-950/65
          via-slate-950/10
          to-slate-950/20
        " />

        {/* COVER TOP BADGES */}
        <div className="
          absolute left-3 right-3 top-3
          flex items-center justify-between
          sm:left-5 sm:right-5 sm:top-5
        ">

          {/* VERIFIED */}
          {isVerified && (
            <div className="
              flex items-center gap-1.5
              rounded-full border border-white/30
              bg-white/90 px-3 py-1.5
              text-[10px] font-extrabold
              text-emerald-800 shadow-lg
              backdrop-blur-xl sm:text-xs
            ">
              <ShieldCheck size={14} />
              Verified Store
            </div>
          )}

          {/* OPEN STATUS */}
          <div className="
            ml-auto flex items-center gap-2
            rounded-full border border-white/30
            bg-white/95 px-3 py-1.5
            text-[10px] font-bold
            text-slate-900 shadow-lg
            backdrop-blur-xl sm:text-xs
          ">
            <span className="
              relative flex h-2 w-2
            ">
              <span className="
                absolute inline-flex h-full w-full
                animate-ping rounded-full
                bg-emerald-400 opacity-60
              " />
              <span className="
                relative inline-flex h-2 w-2
                rounded-full bg-emerald-600
              " />
            </span>

            {openStatusText}
          </div>
        </div>

        {/* COVER BOTTOM TEXT */}
        <div className="
          absolute bottom-5 left-4
          max-w-[80%] text-white
          sm:bottom-7 sm:left-7
        ">
          <p className="
            mb-1 text-[10px] font-bold
            uppercase tracking-[0.2em]
            text-white/80 sm:text-xs
          ">
            Discover local shopping
          </p>

          <h2 className="
            text-xl font-black
            tracking-tight sm:text-2xl
            lg:text-3xl
          ">
            Your neighbourhood store
          </h2>
        </div>
      </div>

      {/* ================================= */}
      {/* 2. SHOP PROFILE CARD */}
      {/* ================================= */}

      <div className="
        relative z-10
        -mt-8 mx-2
        rounded-2xl border border-slate-200/80
        bg-white p-4
        shadow-xl shadow-slate-900/5
        sm:-mt-12 sm:mx-5 sm:rounded-3xl
        sm:p-6
        lg:-mt-14 lg:mx-8
        lg:p-7
      ">

        <div className="
          flex flex-col gap-5
          xl:flex-row xl:items-center
          xl:justify-between
        ">

          {/* ================================= */}
          {/* LEFT: SHOP IDENTITY */}
          {/* ================================= */}

          <div className="
            flex min-w-0 items-start gap-3
            sm:gap-5
          ">

            {/* SHOP AVATAR */}
            <div className="
              relative flex h-[66px] w-[66px]
              shrink-0 items-center
              justify-center rounded-2xl
              border-4 border-white
              bg-gradient-to-br
              from-emerald-700 to-emerald-950
              text-xl font-black
              tracking-wider text-white
              shadow-lg shadow-emerald-900/20
              sm:h-[88px] sm:w-[88px]
              sm:rounded-[22px] sm:text-2xl
            ">
              {avatarText}

              {isVerified && (
                <span className="
                  absolute -bottom-1 -right-1
                  flex h-6 w-6 items-center
                  justify-center rounded-full
                  border-[3px] border-white
                  bg-emerald-600 text-white
                ">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </div>

            {/* SHOP DETAILS */}
            <div className="min-w-0 flex-1 space-y-2">

              {/* NAME AND BADGES */}
              <div className="
                flex flex-wrap items-center gap-2
              ">
                <h1 className="
                  text-xl font-black
                  leading-tight tracking-tight
                  text-slate-950
                  sm:text-2xl lg:text-3xl
                ">
                  {shopName}
                </h1>

                {isTopRated && (
                  <span className="
                    inline-flex items-center gap-1
                    rounded-lg border border-amber-200
                    bg-amber-50 px-2 py-1
                    text-[10px] font-extrabold
                    text-amber-800
                  ">
                    <Award size={13} />
                    Top Rated
                  </span>
                )}
              </div>

              {/* ADDRESS */}
              <div className="
                flex min-w-0 items-start gap-1.5
                text-xs leading-5 text-slate-500
                sm:text-sm
              ">
                <MapPin
                  size={15}
                  className="
                    mt-0.5 shrink-0
                    text-emerald-600
                  "
                />

                <span className="min-w-0">
                  {address}
                  <span className="
                    mx-1 font-bold text-slate-300
                  ">
                    ·
                  </span>
                  <span className="
                    font-bold text-emerald-700
                  ">
                    {distance}
                  </span>
                </span>
              </div>

              {/* SHOP STATISTICS */}
              <div className="
                flex flex-wrap items-center
                gap-x-3 gap-y-2 pt-1
              ">

                {/* RATING */}
                <div className="flex items-center gap-1.5">
                  <Star
                    size={15}
                    className="
                      fill-amber-400
                      text-amber-400
                    "
                  />

                  <span className="
                    text-xs font-black
                    text-slate-900
                  ">
                    {Number.isFinite(rating)
                      ? rating.toFixed(1)
                      : '0.0'}
                  </span>

                  <span className="
                    text-[11px] font-medium
                    text-slate-400
                  ">
                    ({reviewsCount})
                  </span>
                </div>

                <span className="
                  hidden h-4 w-px
                  bg-slate-200 sm:block
                " />

                {/* PRODUCTS */}
                <div className="
                  flex items-center gap-1.5
                  text-xs text-slate-600
                ">
                  <Package
                    size={14}
                    className="text-slate-400"
                  />
                  <strong className="text-slate-900">
                    {productsCount}
                  </strong>
                  Products
                </div>

                <span className="
                  hidden h-4 w-px
                  bg-slate-200 sm:block
                " />

                {/* FOLLOWERS */}
                <div className="
                  flex items-center gap-1.5
                  text-xs text-slate-600
                ">
                  <Users
                    size={14}
                    className="text-slate-400"
                  />
                  <strong className="text-slate-900">
                    {followersCount}
                  </strong>
                </div>

                <span className="
                  hidden h-4 w-px
                  bg-slate-200 sm:block
                " />

                {/* RESPONSE RATE */}
                <div className="
                  flex items-center gap-1.5
                  text-xs text-slate-600
                ">
                  <Clock
                    size={14}
                    className="text-emerald-600"
                  />
                  <strong className="text-emerald-700">
                    {responseRate}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* ================================= */}
          {/* RIGHT: CONTACT ACTIONS */}
          {/* ================================= */}

          <div className="
            flex flex-wrap items-center gap-2
            border-t border-slate-100 pt-4
            xl:justify-end
            xl:border-0 xl:pt-0
          ">

            {/* CHAT */}
            <button
              type="button"
              onClick={onChat}
              disabled={!onChat}
              className="
                inline-flex h-10 flex-1
                items-center justify-center gap-2
                rounded-xl bg-emerald-800
                px-4 text-xs font-bold text-white
                shadow-md shadow-emerald-900/10
                transition-all duration-200
                hover:bg-emerald-900
                active:scale-95
                disabled:cursor-not-allowed
                disabled:opacity-50
                sm:flex-none sm:text-sm
              "
            >
              <MessageSquare size={16} />
              Chat
            </button>

            {/* WHATSAPP */}
            <button
              type="button"
              onClick={onWhatsApp}
              disabled={!onWhatsApp}
              className="
                inline-flex h-10 flex-1
                items-center justify-center gap-2
                rounded-xl border border-emerald-200
                bg-emerald-50 px-3.5
                text-xs font-bold text-emerald-800
                transition-all duration-200
                hover:bg-emerald-100
                active:scale-95
                disabled:cursor-not-allowed
                disabled:opacity-50
                sm:flex-none sm:text-sm
              "
            >
              <MessageSquare size={16} />
              WhatsApp
            </button>

            {/* CALL */}
            <button
              type="button"
              onClick={onCall}
              disabled={!onCall}
              aria-label="Call shop"
              title="Call shop"
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl border border-slate-200
                bg-white text-slate-600
                transition-all duration-200
                hover:border-emerald-300
                hover:bg-emerald-50
                hover:text-emerald-700
                active:scale-95
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              <Phone size={17} />
            </button>

            {/* DIRECTIONS */}
            <button
              type="button"
              onClick={onGetDirections}
              disabled={!onGetDirections}
              aria-label="Get directions"
              title="Get directions"
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl border border-slate-200
                bg-white text-emerald-700
                transition-all duration-200
                hover:border-emerald-300
                hover:bg-emerald-50
                active:scale-95
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              <Navigation size={17} />
            </button>

            {/* FOLLOW */}
            <button
              type="button"
              onClick={handleFollow}
              aria-pressed={isFollowing}
              className={`
                inline-flex h-10 flex-1
                items-center justify-center gap-2
                rounded-xl border px-4
                text-xs font-bold
                transition-all duration-300
                active:scale-95
                sm:flex-none sm:text-sm
                ${
                  isFollowing
                    ? `
                      border-emerald-200
                      bg-emerald-50
                      text-emerald-800
                    `
                    : `
                      border-slate-200
                      bg-white
                      text-slate-700
                      hover:border-emerald-300
                      hover:bg-emerald-50
                      hover:text-emerald-800
                    `
                }
              `}
            >
              {isFollowing ? (
                <>
                  <Check size={16} />
                  Following
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  Follow
                </>
              )}
            </button>
          </div>
        </div>

        {/* BOTTOM TRUST INDICATORS */}
        <div className="
          mt-5 flex flex-wrap items-center
          gap-x-5 gap-y-2
          border-t border-slate-100 pt-4
        ">
          {isVerified && (
            <div className="
              flex items-center gap-1.5
              text-[10px] font-semibold
              text-slate-500 sm:text-xs
            ">
              <ShieldCheck
                size={14}
                className="text-emerald-600"
              />
              Trusted Local Seller
            </div>
          )}

          {isTopRated && (
            <div className="
              flex items-center gap-1.5
              text-[10px] font-semibold
              text-slate-500 sm:text-xs
            ">
              <Award
                size={14}
                className="text-amber-500"
              />
              Highly Rated Store
            </div>
          )}

          <div className="
            flex items-center gap-1.5
            text-[10px] font-semibold
            text-slate-500 sm:text-xs
          ">
            <CheckCircle2
              size={14}
              className="text-emerald-600"
            />
            Local Shopping Experience
          </div>
        </div>
      </div>
    </section>
  );
}
