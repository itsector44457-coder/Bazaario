'use client';

import React, { ReactNode } from 'react';
import Link from 'next/link';
import Logo from '@/components/navbar/Logo';

interface AuthLayoutProps {
  children: ReactNode;
  activeTab: 'login' | 'signup';
  role?: 'shopper' | 'seller' | 'admin';
}

export default function AuthLayout({ children, activeTab, role = 'shopper' }: AuthLayoutProps) {
  const portalContent = {
    shopper: {
      title: 'Shop your neighbourhood.',
      description: 'Discover local stores, compare products, and order from businesses near you.',
    },
    seller: {
      title: 'Grow your local business.',
      description: 'Manage your shop, products, and orders from your dedicated seller workspace.',
    },
    admin: {
      title: 'Bazaario administration.',
      description: 'Authorized administrators can securely manage marketplace operations.',
    },
  }[role];
  const signupHref = role === 'seller' ? '/seller/register' : '/signup';
  const showSignup = role !== 'admin';

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-white">
      {/* Left Column: Atmospheric Indian Bazaar Visuals & Stats */}
      <div className="relative md:w-1/2 lg:w-[48%] min-h-[460px] md:min-h-screen bg-[#032a1d] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between overflow-hidden">
        {/* Decorative emerald pattern background */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(16,185,129,0.22),transparent_45%),radial-gradient(circle_at_80%_75%,rgba(245,158,11,0.14),transparent_40%)] pointer-events-none" />

        {/* Emerald Gradient Overlay for High Contrast Text */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#021f15] via-[#043324]/85 to-[#043324]/90 pointer-events-none" />

        {/* 1. Top Logo */}
        <div className="relative z-10 self-start">
          <Logo variant="dark" size="md" />
        </div>

        {/* 2. Middle Hero Typography & 3 Stat Cards */}
        <div className="relative z-10 my-auto py-8 space-y-7 max-w-lg">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.12]">
              {portalContent.title}
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/80 leading-relaxed font-normal">
              {portalContent.description}
            </p>
          </div>

        </div>

        <div className="relative z-10 pt-4 text-xs text-emerald-200/70">
          Bazaario · Local marketplace platform
        </div>
      </div>

      {/* Right Column: Form Container */}
      <div className="md:w-1/2 lg:w-[52%] flex flex-col justify-center items-center px-6 sm:px-12 lg:px-16 py-10 md:py-16">
        <div className="w-full max-w-md space-y-6">
          {/* Top Segmented Log in / Sign up Pill Switcher */}
          <div className="bg-[#f3f4f6] p-1 rounded-2xl flex items-center max-w-sm mx-auto shadow-inner select-none">
            <Link
              href={role === 'seller' ? '/seller/login' : role === 'admin' ? '/admin/login' : '/login'}
              className={`flex-1 text-center py-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                activeTab === 'login'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Log in
            </Link>
            {showSignup && (
              <Link
                href={signupHref}
                className={`flex-1 text-center py-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                  activeTab === 'signup'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                Sign up
              </Link>
            )}
          </div>

          {/* Form Content Injected Here */}
          {children}
        </div>
      </div>
    </div>
  );
}
