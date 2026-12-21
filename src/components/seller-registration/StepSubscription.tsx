'use client';

import React, { useEffect, useRef } from 'react';
import { CheckCircle2, Loader2, AlertCircle, Shield, Zap, Headphones } from 'lucide-react';
import { useSubscriptionPlan, useSubscriptionStatus, useCreateSubscriptionOrder } from '@/lib/hooks/useSubscription';
import type { PayUOrderResponse } from '@/lib/api/types';

interface StepSubscriptionProps {
  onBack: () => void;
  onAlreadyPaid: () => void;
  shopId?: string;
}

export default function StepSubscription({ onBack, onAlreadyPaid, shopId }: StepSubscriptionProps) {
  const { data: plan, isLoading: planLoading } = useSubscriptionPlan();
  const { data: statusData, isLoading: statusLoading } = useSubscriptionStatus();
  const createOrder = useCreateSubscriptionOrder();
  const formRef = useRef<HTMLFormElement>(null);
  const payuDataRef = useRef<PayUOrderResponse | null>(null);

  // Auto-advance if already paid
  useEffect(() => {
    if (statusData?.is_active) {
      onAlreadyPaid();
    }
  }, [statusData?.is_active, onAlreadyPaid]);

  const handlePayNow = () => {
    createOrder.mutate(shopId, {
      onSuccess: (data) => {
        payuDataRef.current = data;
        // Small delay so React can render the hidden form before submit
        setTimeout(() => {
          if (formRef.current) {
            formRef.current.submit();
          }
        }, 150);
      },
    });
  };

  const isLoading = planLoading || statusLoading;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-[#059669]" />
        <p className="mt-3 text-sm text-gray-500">Loading subscription details...</p>
      </div>
    );
  }

  if (statusData?.is_active) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 className="h-8 w-8 text-[#059669]" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-gray-900">Subscription Active</h3>
        <p className="mt-1 text-sm text-gray-500">Your subscription payment has been confirmed.</p>
        <button
          type="button"
          onClick={onAlreadyPaid}
          className="mt-6 rounded-2xl bg-[#059669] px-8 py-3 text-sm font-bold text-white transition hover:bg-[#047857]"
        >
          Continue
        </button>
      </div>
    );
  }

  const payuData = payuDataRef.current;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-black text-gray-900">Seller Subscription</h2>
        <p className="mt-1 text-sm text-gray-500">
          Complete your subscription payment to unlock document upload and start selling.
        </p>
      </div>

      {/* Plan card */}
      <div className="rounded-3xl border border-gray-100 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#059669]">
              {plan?.billing_cycle === 'one_time' ? 'One-time fee' : plan?.billing_cycle ?? 'Subscription'}
            </span>
            <h3 className="mt-1 text-2xl font-black text-gray-900">
              ₹{plan ? Number(plan.price).toLocaleString('en-IN') : '—'}
            </h3>
            <p className="mt-0.5 text-sm font-semibold text-gray-700">{plan?.name ?? 'Bazaario Seller Plan'}</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#059669] text-white">
            <Shield className="h-6 w-6" />
          </div>
        </div>

        {plan?.description && (
          <p className="mt-3 text-sm text-gray-500">{plan.description}</p>
        )}

        <ul className="mt-4 space-y-2">
          {[
            'Verified seller badge on your shop',
            'Upload KYC & verification documents',
            'Start listing products immediately',
            'Priority customer support',
          ].map((benefit) => (
            <li key={benefit} className="flex items-center gap-2 text-sm text-gray-700">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
              {benefit}
            </li>
          ))}
        </ul>
      </div>

      {/* Benefits strip */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Shield, label: 'Secure payment', sub: 'via PayU' },
          { icon: Zap, label: 'Instant activation', sub: 'after payment' },
          { icon: Headphones, label: '24/7 support', sub: 'for sellers' },
        ].map(({ icon: Icon, label, sub }) => (
          <div key={label} className="flex flex-col items-center rounded-2xl border border-gray-100 p-3 text-center">
            <Icon className="h-5 w-5 text-[#059669]" />
            <span className="mt-1 text-[11px] font-bold text-gray-700">{label}</span>
            <span className="text-[10px] text-gray-400">{sub}</span>
          </div>
        ))}
      </div>

      {/* Error state */}
      {createOrder.isError && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
          <p className="text-sm text-red-700">
            {createOrder.error instanceof Error
              ? createOrder.error.message
              : 'Payment initiation failed. Please try again.'}
          </p>
        </div>
      )}

      {/*
        Hidden PayU form — submitted programmatically after createOrder succeeds.
        PayU requires ALL mandatory fields as POST params to its payment URL.
        Mandatory: key, txnid, amount, productinfo, firstname, email, phone, surl, furl, hash
      */}
      {payuData && (
        <form
          ref={formRef}
          method="POST"
          action={payuData.payu_base_url}
          style={{ display: 'none' }}
        >
          <input type="hidden" name="key" value={payuData.key} />
          <input type="hidden" name="txnid" value={payuData.txnid} />
          <input type="hidden" name="amount" value={payuData.amount} />
          <input type="hidden" name="productinfo" value={String(payuData.productinfo)} />
          <input type="hidden" name="firstname" value={payuData.firstname} />
          <input type="hidden" name="email" value={payuData.email} />
          <input type="hidden" name="phone" value={payuData.phone} />
          <input type="hidden" name="surl" value={payuData.surl} />
          <input type="hidden" name="furl" value={payuData.furl} />
          <input type="hidden" name="hash" value={payuData.hash} />
          <input type="hidden" name="service_provider" value={payuData.service_provider ?? 'payu_paisa'} />
        </form>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-2xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          Back
        </button>
        <button
          type="button"
          onClick={handlePayNow}
          disabled={createOrder.isPending || !plan}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#059669] py-3 text-sm font-bold text-white transition hover:bg-[#047857] disabled:opacity-60"
        >
          {createOrder.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Preparing payment...
            </>
          ) : (
            <>
              <Shield className="h-4 w-4" />
              Pay ₹{plan ? Number(plan.price).toLocaleString('en-IN') : '—'} via PayU
            </>
          )}
        </button>
      </div>

      <p className="text-center text-[11px] text-gray-400">
        🔒 Secured by PayU · 256-bit SSL encryption
      </p>
    </div>
  );
}
