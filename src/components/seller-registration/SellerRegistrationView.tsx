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
    shopName: '',
    category: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    openTime: '',
    closeTime: '',
    hasDelivery: false,
    hasPickup: false,
  });

  const [kycData, setKycData] = useState<OwnerKYCFormData>({
    ownerName: authUser?.name ?? '',
    email: authUser?.email ?? '',
    phone: authUser?.phone ?? '',
    panNumber: '',
    aadhaarNumber: '',
    gstin: '',
  });

  const [bankData, setBankData] = useState<BankDetailsFormData>({
    accountNumber: '',
    confirmAccountNumber: '',
    ifscCode: '',
  });

  const ownerKycData: OwnerKYCFormData = {
    ...kycData,
    ownerName: authUser?.name ?? kycData.ownerName,
    email: authUser?.email ?? kycData.email,
    phone: authUser?.phone ?? kycData.phone,
  };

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
      router.push('/seller/register?next=/seller-registration');
      return;
    }

    try {
      const created = (await createShop.mutateAsync({
        name: shopData.shopName,
        category: CATEGORY_MAP[shopData.category] ?? shopData.category,
        phone: shopData.phone || kycData.phone,
        address: shopData.address,
        city: shopData.city,
        pincode: shopData.pincode,
        open_time: shopData.openTime,
        close_time: shopData.closeTime,
        has_delivery: shopData.hasDelivery,
        has_pickup: shopData.hasPickup,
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
          data={ownerKycData}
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
          kycData={ownerKycData}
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

