'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Step1ShopDetails, { ShopDetailsFormData } from './Step1ShopDetails';
import Step2OwnerKYC, { OwnerKYCFormData } from './Step2OwnerKYC';
import Step3BankDetails, { BankDetailsFormData } from './Step3BankDetails';
import Step4Review from './Step4Review';
import { useCreateShop } from '@/lib/hooks/useShops';
import { useAuthStore } from '@/lib/store/authStore';
import type { Shop } from '@/lib/api/types';

const CATEGORY_MAP: Record<string, string> = {
  'Electronics & Mobiles': 'electronics',
  'Grocery & Staples': 'grocery',
  'Fashion & Apparel': 'fashion',
  'Home & Kitchen': 'home',
  'Pharmacy & Wellness': 'health',
  'Footwear & Accessories': 'fashion',
  'Bakery & Sweets': 'food',
};

function to24HourTime(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (/^\d{1,2}:\d{2}$/.test(trimmed)) return trimmed.padStart(5, '0');
  const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return fallback;
  let hours = parseInt(match[1], 10);
  const mins = match[2];
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${mins}`;
}

const STEPS = [
  { id: 1, label: '1. Shop details' },
  { id: 2, label: '2. Owner & KYC' },
  { id: 3, label: '3. Bank details' },
  { id: 4, label: '4. Review' },
];

export default function SellerRegistrationView() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authUser = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const setAuth = useAuthStore((s) => s.setAuth);
  const createShop = useCreateShop();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);

  // Form State across all 4 steps
  const [shopData, setShopData] = useState<ShopDetailsFormData>({
    shopName: 'Sharma Electronics',
    category: 'Electronics & Mobiles',
    phone: '+91 98330 21045',
    address: 'Shop 14, Lokhandwala Market, Andheri West',
    city: 'Mumbai',
    pincode: '400053',
    openTime: '10:00 AM',
    closeTime: '9:30 PM',
    hasDelivery: true,
    hasPickup: true,
    photoUrl: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=400&q=80',
  });

  const [kycData, setKycData] = useState<OwnerKYCFormData>({
    ownerName: 'Rajesh Sharma',
    email: 'rajesh.sharma@sharmaelectronics.in',
    phone: '+91 98330 21045',
    panNumber: 'ABCPS1234F',
    panFileUploaded: true,
    aadhaarNumber: 'XXXX-XXXX-4821',
    aadhaarFileUploaded: true,
    gstin: '27ABCPS1234F1Z5',
  });

  const [bankData, setBankData] = useState<BankDetailsFormData>({
    accountHolderName: 'SHARMA ELECTRONICS',
    bankName: 'HDFC Bank',
    accountType: 'current',
    accountNumber: '50200012345678',
    confirmAccountNumber: '50200012345678',
    ifscCode: 'HDFC0000240',
    chequeFileUploaded: true,
  });

  const handleUpdateShop = (updates: Partial<ShopDetailsFormData>) => {
    setShopData((prev) => ({ ...prev, ...updates }));
  };

  const handleUpdateKyc = (updates: Partial<OwnerKYCFormData>) => {
    setKycData((prev) => ({ ...prev, ...updates }));
  };

  const handleUpdateBank = (updates: Partial<BankDetailsFormData>) => {
    setBankData((prev) => ({ ...prev, ...updates }));
  };

  const handleSubmitAll = async () => {
    setSubmitError(null);
    if (!isAuthenticated) {
      router.push('/login?redirect=/seller-registration');
      return;
    }

    try {
      const created = (await createShop.mutateAsync({
        name: shopData.shopName,
        category: CATEGORY_MAP[shopData.category] ?? shopData.category,
        phone: shopData.phone || kycData.phone,
        address: shopData.address,
        city: shopData.city || 'Mumbai',
        pincode: shopData.pincode,
        open_time: to24HourTime(shopData.openTime, '10:00'),
        close_time: to24HourTime(shopData.closeTime, '21:30'),
        has_delivery: shopData.hasDelivery,
        has_pickup: shopData.hasPickup,
        photo_url: shopData.photoUrl,
        pan_number: kycData.panNumber,
        aadhaar_number: kycData.aadhaarNumber,
        gstin: kycData.gstin || undefined,
        bank_account: bankData.accountNumber,
        ifsc_code: bankData.ifscCode,
      })) as Shop & { accessToken?: string };

      if (authUser && (created.accessToken || accessToken)) {
        setAuth(
          { ...authUser, role: 'seller' },
          created.accessToken || accessToken || ''
        );
      }

      router.push('/seller-verification');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit application. Please try again.'
      );
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs flex-1">
      {/* 1. 4-Step Progress Stepper */}
      <div className="border-b border-gray-100 pb-5 mb-6">
        <div className="grid grid-cols-4 gap-2 sm:gap-4 text-center">
          {STEPS.map((s) => {
            const isActive = currentStep === s.id;
            const isCompleted = currentStep > s.id;

            return (
              <div key={s.id} className="relative">
                <span
                  className={`block text-[11px] sm:text-xs font-bold truncate mb-2 ${
                    isActive
                      ? 'text-[#059669]'
                      : isCompleted
                      ? 'text-gray-900'
                      : 'text-gray-400'
                  }`}
                >
                  {s.label}
                </span>

                <div
                  className={`h-1 rounded-full transition-all ${
                    isActive || isCompleted ? 'bg-[#059669]' : 'bg-gray-100'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Step Views */}
      {currentStep === 1 && (
        <Step1ShopDetails
          data={shopData}
          onChange={handleUpdateShop}
          onNext={() => setCurrentStep(2)}
        />
      )}

      {currentStep === 2 && (
        <Step2OwnerKYC
          data={kycData}
          onChange={handleUpdateKyc}
          onNext={() => setCurrentStep(3)}
          onBack={() => setCurrentStep(1)}
        />
      )}

      {currentStep === 3 && (
        <Step3BankDetails
          data={bankData}
          onChange={handleUpdateBank}
          onNext={() => setCurrentStep(4)}
          onBack={() => setCurrentStep(2)}
        />
      )}

      {currentStep === 4 && (
        <Step4Review
          shopData={shopData}
          kycData={kycData}
          bankData={bankData}
          onEditStep={(step) => setCurrentStep(step)}
          onSubmit={handleSubmitAll}
          onBack={() => setCurrentStep(3)}
          isSubmitting={createShop.isPending}
          error={submitError}
        />
      )}
    </div>
  );
}

