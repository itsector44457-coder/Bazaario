'use client';

import React from 'react';
import Link from 'next/link';
import Logo from '@/components/navbar/Logo';

interface FooterProps {
  onOpenOrders?: () => void;
  onOpenMessages?: () => void;
  onRegisterShop?: () => void;
  className?: string;
}

export default function Footer({
  onOpenOrders,
  onOpenMessages,
  onRegisterShop,
  className = '',
}: FooterProps) {
  return (
    <footer
      className={`w-full bg-[#042d1f] text-white pt-14 pb-8 select-none ${className}`}
      aria-label="Bazaario Footer"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Mobile compact footer */}
        <div className="md:hidden text-center space-y-3 pb-6">
          <Logo variant="dark" size="sm" />
          <p className="text-xs text-emerald-100/70">Your neighbourhood bazaar, online.</p>
          <a href="mailto:connect@bazaario.online" className="text-xs text-emerald-200/80 underline">
            connect@bazaario.online
          </a>
          <p className="text-[10px] text-emerald-300/60">© {new Date().getFullYear()} Bazaario</p>
        </div>

        {/* Main Footer Grid (desktop/tablet) */}
        <div className="hidden md:grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 pb-12 border-b border-emerald-900/60">
          {/* Column 1: Brand & Bio (Spans 4 cols) */}
          <div className="md:col-span-4 space-y-4">
            {/* Logo */}
            <Logo variant="dark" size="md" />

            {/* Description */}
            <p className="text-xs sm:text-sm text-emerald-100/70 max-w-sm leading-relaxed">
              Your neighbourhood bazaar, online. Discover, chat and order from verified local shops.
            </p>

            {/* Support Email */}
            <p className="text-xs sm:text-sm text-emerald-200/80">
              <a
                href="mailto:connect@bazaario.online"
                className="hover:text-white underline-offset-2 hover:underline transition"
              >
                connect@bazaario.online
              </a>
            </p>
          </div>

            {/* Column 2: Shoppers */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-white tracking-wide">
              Shoppers
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-emerald-100/70">
              <li>
                {onOpenOrders ? (
                  <button
                    type="button"
                    onClick={onOpenOrders}
                    className="hover:text-white transition cursor-pointer text-left"
                  >
                    My Orders
                  </button>
                ) : (
                  <Link href="/orders" className="hover:text-white transition">
                    My Orders
                  </Link>
                )}
              </li>
              <li>
                {onOpenOrders ? (
                  <button type="button" onClick={onOpenOrders} className="hover:text-white transition cursor-pointer text-left">Track Order</button>
                ) : (
                  <Link href="/order-tracking" className="hover:text-white transition">Track Order</Link>
                )}
              </li>
              <li>
                {onOpenMessages ? (
                  <button
                    type="button"
                    onClick={onOpenMessages}
                    className="hover:text-white transition cursor-pointer text-left"
                  >
                    Messages
                  </button>
                ) : (
                  <Link href="/messages" className="hover:text-white transition">
                    Messages
                  </Link>
                )}
              </li>
            </ul>
          </div>

          {/* Column 3: Shop Owners */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-white tracking-wide">
              Shop Owners
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-emerald-100/70">
              <li>
                {onRegisterShop ? (
                  <button type="button" onClick={onRegisterShop} className="hover:text-white transition cursor-pointer text-left">
                    Register shop
                  </button>
                ) : (
                  <Link href="/seller/register" className="hover:text-white transition">Register shop</Link>
                )}
              </li>
              <li>
                {onRegisterShop ? (
                  <button type="button" onClick={onRegisterShop} className="hover:text-white transition cursor-pointer text-left">
                    Seller dashboard
                  </button>
                ) : (
                  <Link href="/seller/products" className="hover:text-white transition">Seller dashboard</Link>
                )}
              </li>
              <li>
                <Link href="/seller/earnings" className="hover:text-white transition">
                  Commission & payouts
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Policies (Required for Razorpay & compliance) */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-white tracking-wide">
              Policies
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-emerald-100/70">
              <li><Link href="/privacy-policy" className="hover:text-white transition">Privacy Policy</Link></li>
              <li><Link href="/terms-and-conditions" className="hover:text-white transition">Terms &amp; Conditions</Link></li>
              <li><Link href="/refund-policy" className="hover:text-white transition">Refund &amp; Cancellation</Link></li>
              <li><Link href="/shipping-policy" className="hover:text-white transition">Shipping &amp; Delivery</Link></li>
            </ul>
          </div>

          {/* Column 5: Company */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-white tracking-wide">
              Company
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-emerald-100/70">
              <li><Link href="/contact" className="hover:text-white transition">Contact Us</Link></li>
              <li><Link href="/faq" className="hover:text-white transition">FAQ</Link></li>
              <li><a href="mailto:connect@bazaario.online" className="hover:text-white transition">Help center</a></li>
              <li><Link href="/admin/login" className="hover:text-white transition">Admin login</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Centered Copyright Bar */}
        <div className="hidden md:block pt-8 text-center">
          <p className="text-xs text-emerald-200/50 font-medium">
            © 2026 Bazaario · <a href="https://bazaario.online" className="hover:text-emerald-100 transition">bazaario.online</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
