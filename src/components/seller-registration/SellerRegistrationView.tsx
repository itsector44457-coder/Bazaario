'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import Step1ShopDetails from './Step1ShopDetails';
import Step2OwnerKYC from './Step2OwnerKYC';
import Step3BankDetails from './Step3BankDetails';
import Step4Review from './Step4Review';
import StepSubscription from './StepSubscription';
import { useCreateShop } from '@/lib/hooks/useShops';
import { useAuthStore } from '@/lib/store/authStore';
import { useSellerSignupStore } from '@/lib/store/sellerSignupStore';
import { useSellerRegistrationStore } from '@/lib/store/sellerRegistrationStore';
import * as authApi from '@/lib/api/auth';
import type { SellerApplicationDocumentType } from '@/lib/api/auth';
import { uploadVerification } from '@/lib/api/seller';
import type { Shop } from '@/lib/api/types';

const CATEGORY_MAP: Record<string, string> = {
  'Electronics & Mobiles': 'electronics',
  'Grocery & Staples': 'grocery',
  'Fashion & Apparel': 'fashion',
  'Home & Kitchen': 'home',
  'Footwear & Accessories': 'fashion',
  'Bakery & Sweets': 'food',
};

const STEPS = [
  { id: 1, label: '1. Shop details' },
  { id: 2, label: '2. Owner & KYC' },
  { id: 3, label: '3. Subscription' },
  { id: 4, label: '4. Bank details' },
  { id: 5, label: '5. Review' },
];

const DOCUMENT_TYPES: SellerApplicationDocumentType[] = [
  'shop_front',
  'pan_card',
  'aadhaar_card',
  'bank_proof',
];

export default function SellerRegistrationView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authUser = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const setAuth = useAuthStore((s) => s.setAuth);
  const pendingGoogleSignup = useSellerSignupStore((s) => s.pendingGoogleSignup);
  const clearGoogleSignup = useSellerSignupStore((s) => s.clearGoogleSignup);
  const createShop = useCreateShop();

  // ── Persisted store (survives refresh) ──────────────────────────────────────
  const {
    currentStep,
    shopData,
    kycData,
    bankData,
    documentUrls,
    documentPublicIds,
    setCurrentStep,
    updateShopData,
    updateKycData,
    updateBankData,
    setDocumentUrl,
    setDocumentPublicId,
    clearDocumentUrl,
    clearAll,
  } = useSellerRegistrationStore();

  // ── Non-persisted state (files can't be serialized to localStorage) ──────────
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmittingGoogleSignup, setIsSubmittingGoogleSignup] = useState(false);
  const [documentFiles, setDocumentFiles] = useState<
    Partial<Record<SellerApplicationDocumentType, File>>
  >({});
  const [documentUploading, setDocumentUploading] = useState<
    Partial<Record<SellerApplicationDocumentType, boolean>>
  >({});
  const [documentUploadErrors, setDocumentUploadErrors] = useState<
    Partial<Record<SellerApplicationDocumentType, string>>
  >({});

  const searchParams = useSearchParams();
  const paymentResult = searchParams.get('payment');

  // When user returns from a redirect-based payment with ?payment=success, advance to bank details
  React.useEffect(() => {
    if (paymentResult === 'success' && currentStep === 3) {
      setCurrentStep(4);
    }
  }, [paymentResult, currentStep, setCurrentStep]);

  // Merge auth user data into KYC so name/email/phone prefill after login
  const ownerKycData = {
    ...kycData,
    ownerName: authUser?.name ?? pendingGoogleSignup?.name ?? kycData.ownerName,
    email: authUser?.email ?? pendingGoogleSignup?.email ?? kycData.email,
    phone: authUser?.phone ?? kycData.phone,
  };

  // ── Document handlers ───────────────────────────────────────────────────────
  const handleDocumentSelect = async (
    docType: SellerApplicationDocumentType,
    file: File
  ) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setDocumentUploadErrors((prev) => ({ ...prev, [docType]: 'Choose a JPG, PNG, or WebP image.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setDocumentUploadErrors((prev) => ({ ...prev, [docType]: 'Image must be 5 MB or smaller.' }));
      return;
    }

    setDocumentFiles((prev) => ({ ...prev, [docType]: file }));
    setDocumentUploadErrors((prev) => ({ ...prev, [docType]: undefined }));
    clearDocumentUrl(docType);

    if (!pendingGoogleSignup) return;

    setDocumentUploading((prev) => ({ ...prev, [docType]: true }));
    try {
      const uploaded = await authApi.uploadGoogleSellerDocument(
        pendingGoogleSignup.idToken,
        docType,
        file
      );
      setDocumentUrl(docType, uploaded.file_url);
      if (uploaded.public_id) setDocumentPublicId(docType, uploaded.public_id);
    } catch (err) {
      setDocumentUploadErrors((prev) => ({
        ...prev,
        [docType]: err instanceof Error ? err.message : 'Image upload failed. Try again.',
      }));
    } finally {
      setDocumentUploading((prev) => ({ ...prev, [docType]: false }));
    }
  };

  const handleDocumentClear = (docType: SellerApplicationDocumentType) => {
    setDocumentFiles((prev) => ({ ...prev, [docType]: undefined }));
    setDocumentUploadErrors((prev) => ({ ...prev, [docType]: undefined }));
    clearDocumentUrl(docType);
  };

  const hasDocumentUploadInProgress = Object.values(documentUploading).some(Boolean);
  const hasDocumentUploadError = Object.values(documentUploadErrors).some(Boolean);

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmitAll = async () => {
    setSubmitError(null);
    if (hasDocumentUploadInProgress) {
      setSubmitError('Wait for the selected images to finish uploading.');
      return;
    }
    if (hasDocumentUploadError) {
      setSubmitError('Please fix or retry the failed image uploads before submitting.');
      return;
    }

    if (pendingGoogleSignup) {
      setIsSubmittingGoogleSignup(true);
      try {
        const normalizePhone = (value: string) => {
          const phone = value.replace(/\D/g, '').slice(-10);
          if (phone.length !== 10) throw new Error('Enter a valid 10-digit mobile number for the owner and shop.');
          return phone;
        };
        const auth = await authApi.registerGoogleSeller({
          idToken: pendingGoogleSignup.idToken,
          ownerPhone: normalizePhone(ownerKycData.phone),
          termsAccepted: true,
          documents: Object.fromEntries(
            DOCUMENT_TYPES.flatMap((dt) => {
              const url = documentUrls[dt];
              return url ? [[dt, url]] : [];
            })
          ),
          document_public_ids: Object.fromEntries(
            DOCUMENT_TYPES.flatMap((dt) => {
              const pid = documentPublicIds[dt];
              return pid ? [[dt, pid]] : [];
            })
          ),
          shop: {
            name: shopData.shopName.trim(),
            category: CATEGORY_MAP[shopData.category] ?? shopData.category,
            phone: normalizePhone(shopData.phone || ownerKycData.phone),
            address: shopData.address.trim(),
            city: shopData.city.trim(),
            pincode: shopData.pincode.trim(),
            lat: shopData.lat ?? undefined,
            lng: shopData.lng ?? undefined,
            open_time: shopData.openTime,
            close_time: shopData.closeTime,
            has_delivery: shopData.hasDelivery,
            has_pickup: shopData.hasPickup,
            pan_number: kycData.panNumber.trim().toUpperCase(),
            aadhaar_number: kycData.aadhaarNumber.trim(),
            gstin: kycData.gstin.trim().toUpperCase() || undefined,
            bank_account: bankData.accountNumber.trim(),
            ifsc_code: bankData.ifscCode.trim().toUpperCase(),
          },
        });
        setAuth(auth.user, auth.accessToken);
        clearGoogleSignup();
        clearAll(); // clear persisted form
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['seller', 'settings'] }),
          queryClient.invalidateQueries({ queryKey: ['shops'] }),
        ]);
        router.push('/seller/verification');
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : 'Unable to submit application. Please try again.');
      } finally {
        setIsSubmittingGoogleSignup(false);
      }
      return;
    }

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
        lat: shopData.lat ?? undefined,
        lng: shopData.lng ?? undefined,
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
        setAuth({ ...authUser, role: 'seller' }, created.accessToken || accessToken || '');
      }

      const uploadResults = await Promise.all(
        DOCUMENT_TYPES.flatMap((dt) => {
          const file = documentFiles[dt];
          if (!file) return [];
          return [uploadVerification(dt, file).then(() => null, () => dt)];
        })
      );

      clearAll(); // clear persisted form on success
      await queryClient.invalidateQueries({ queryKey: ['seller', 'settings'] });
      const uploadsFailed = uploadResults.some(Boolean);
      router.push(
        uploadsFailed
          ? '/seller/verification'
          : '/seller/verification'
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit application. Please try again.');
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs flex-1">
      {/* 5-Step Progress Stepper */}
      <div className="border-b border-gray-100 pb-5 mb-6">
        <div className="grid grid-cols-5 gap-2 sm:gap-4 text-center">
          {STEPS.map((s) => {
            const isActive = currentStep === s.id;
            const isCompleted = currentStep > s.id;
            return (
              <div key={s.id} className="relative">
                <span
                  className={`block text-[11px] sm:text-xs font-bold truncate mb-2 ${
                    isActive ? 'text-[#059669]' : isCompleted ? 'text-gray-900' : 'text-gray-400'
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

      {/* Step Views */}
      {currentStep === 1 && (
        <Step1ShopDetails
          data={shopData}
          onChange={updateShopData}
          onNext={() => setCurrentStep(2)}
          shopFrontFile={documentFiles.shop_front}
          isUploadingShopFront={documentUploading.shop_front}
          isShopFrontUploaded={Boolean(documentUrls.shop_front)}
          shopFrontUploadError={documentUploadErrors.shop_front}
          onShopFrontSelect={(file) => void handleDocumentSelect('shop_front', file)}
          onShopFrontClear={() => handleDocumentClear('shop_front')}
        />
      )}

      {currentStep === 2 && (
        <Step2OwnerKYC
          data={ownerKycData}
          onChange={updateKycData}
          onNext={() => setCurrentStep(3)}
          onBack={() => setCurrentStep(1)}
          identityReadOnly={Boolean(authUser?.email || pendingGoogleSignup?.email)}
          phoneReadOnly={Boolean(authUser?.phone)}
          panCardFile={documentFiles.pan_card}
          aadhaarCardFile={documentFiles.aadhaar_card}
          isUploadingPanCard={documentUploading.pan_card}
          isUploadingAadhaarCard={documentUploading.aadhaar_card}
          isPanCardUploaded={Boolean(documentUrls.pan_card)}
          isAadhaarCardUploaded={Boolean(documentUrls.aadhaar_card)}
          panCardUploadError={documentUploadErrors.pan_card}
          aadhaarCardUploadError={documentUploadErrors.aadhaar_card}
          onPanCardSelect={(file) => void handleDocumentSelect('pan_card', file)}
          onAadhaarCardSelect={(file) => void handleDocumentSelect('aadhaar_card', file)}
          onPanCardClear={() => handleDocumentClear('pan_card')}
          onAadhaarCardClear={() => handleDocumentClear('aadhaar_card')}
        />
      )}

      {currentStep === 3 && (
        <StepSubscription
          onBack={() => setCurrentStep(2)}
          onAlreadyPaid={() => setCurrentStep(4)}
          shopId={undefined}
        />
      )}

      {currentStep === 4 && (
        <Step3BankDetails
          data={bankData}
          onChange={updateBankData}
          onNext={() => setCurrentStep(5)}
          onBack={() => setCurrentStep(3)}
          bankProofFile={documentFiles.bank_proof}
          isUploadingBankProof={documentUploading.bank_proof}
          isBankProofUploaded={Boolean(documentUrls.bank_proof)}
          bankProofUploadError={documentUploadErrors.bank_proof}
          onBankProofSelect={(file) => void handleDocumentSelect('bank_proof', file)}
          onBankProofClear={() => handleDocumentClear('bank_proof')}
        />
      )}

      {currentStep === 5 && (
        <Step4Review
          shopData={shopData}
          kycData={ownerKycData}
          bankData={bankData}
          onEditStep={(step) => {
            // step 3 (bank) in old 4-step maps to step 4 in new 5-step
            if (step === 3) setCurrentStep(4);
            else setCurrentStep(step);
          }}
          onSubmit={handleSubmitAll}
          onBack={() => setCurrentStep(4)}
          isSubmitting={createShop.isPending || isSubmittingGoogleSignup || hasDocumentUploadInProgress}
          error={submitError}
        />
      )}
    </div>
  );
}
