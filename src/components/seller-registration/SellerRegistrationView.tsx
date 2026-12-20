'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import Step1ShopDetails, { ShopDetailsFormData } from './Step1ShopDetails';
import Step2OwnerKYC, { OwnerKYCFormData } from './Step2OwnerKYC';
import Step3BankDetails, { BankDetailsFormData } from './Step3BankDetails';
import Step4Review from './Step4Review';
import StepSubscription from './StepSubscription';
import { useCreateShop } from '@/lib/hooks/useShops';
import { useAuthStore } from '@/lib/store/authStore';
import { useSellerSignupStore } from '@/lib/store/sellerSignupStore';
import { useSubscriptionStatus } from '@/lib/hooks/useSubscription';
import * as authApi from '@/lib/api/auth';
import type { SellerApplicationDocumentType } from '@/lib/api/auth';
import { uploadVerification } from '@/lib/api/seller';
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
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmittingGoogleSignup, setIsSubmittingGoogleSignup] = useState(false);
  const [documentFiles, setDocumentFiles] = useState<
    Partial<Record<SellerApplicationDocumentType, File>>
  >({});
  const [documentUrls, setDocumentUrls] = useState<
    Partial<Record<SellerApplicationDocumentType, string>>
  >({});
  const [documentPublicIds, setDocumentPublicIds] = useState<
    Partial<Record<SellerApplicationDocumentType, string>>
  >({});
  const [documentUploading, setDocumentUploading] = useState<
    Partial<Record<SellerApplicationDocumentType, boolean>>
  >({});
  const [documentUploadErrors, setDocumentUploadErrors] = useState<
    Partial<Record<SellerApplicationDocumentType, string>>
  >({});

  const searchParams = useSearchParams();
  const paymentResult = searchParams.get('payment');
  const { data: subscriptionStatus } = useSubscriptionStatus();

  // When user returns from PayU with payment=success, advance to bank details (step 4)
  React.useEffect(() => {
    if (paymentResult === 'success' && currentStep === 3) {
      setCurrentStep(4);
    }
  }, [paymentResult, currentStep]);

  // Form State across all steps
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
    ownerName: authUser?.name ?? pendingGoogleSignup?.name ?? '',
    email: authUser?.email ?? pendingGoogleSignup?.email ?? '',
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
    ownerName: authUser?.name ?? pendingGoogleSignup?.name ?? kycData.ownerName,
    email: authUser?.email ?? pendingGoogleSignup?.email ?? kycData.email,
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

  const handleDocumentSelect = async (
    docType: SellerApplicationDocumentType,
    file: File
  ) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setDocumentUploadErrors((previous) => ({
        ...previous,
        [docType]: 'Choose a JPG, PNG, or WebP image.',
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setDocumentUploadErrors((previous) => ({
        ...previous,
        [docType]: 'Image must be 5 MB or smaller.',
      }));
      return;
    }

    setDocumentFiles((previous) => ({ ...previous, [docType]: file }));
    setDocumentUploadErrors((previous) => ({ ...previous, [docType]: undefined }));
    setDocumentUrls((previous) => ({ ...previous, [docType]: undefined }));
    setDocumentPublicIds((previous) => ({ ...previous, [docType]: undefined }));

    if (!pendingGoogleSignup) return;

    setDocumentUploading((previous) => ({ ...previous, [docType]: true }));
    try {
      const uploaded = await authApi.uploadGoogleSellerDocument(
        pendingGoogleSignup.idToken,
        docType,
        file
      );
      setDocumentUrls((previous) => ({ ...previous, [docType]: uploaded.file_url }));
      if (uploaded.public_id) {
        setDocumentPublicIds((previous) => ({ ...previous, [docType]: uploaded.public_id }));
      }
    } catch (err) {
      setDocumentUploadErrors((previous) => ({
        ...previous,
        [docType]: err instanceof Error ? err.message : 'Image upload failed. Try again.',
      }));
    } finally {
      setDocumentUploading((previous) => ({ ...previous, [docType]: false }));
    }
  };

  const handleDocumentClear = (docType: SellerApplicationDocumentType) => {
    setDocumentFiles((previous) => ({ ...previous, [docType]: undefined }));
    setDocumentUrls((previous) => ({ ...previous, [docType]: undefined }));
    setDocumentPublicIds((previous) => ({ ...previous, [docType]: undefined }));
    setDocumentUploadErrors((previous) => ({ ...previous, [docType]: undefined }));
  };

  const hasDocumentUploadInProgress = Object.values(documentUploading).some(Boolean);
  const hasDocumentUploadError = Object.values(documentUploadErrors).some(Boolean);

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
          if (phone.length !== 10) {
            throw new Error('Enter a valid 10-digit mobile number for the owner and shop.');
          }
          return phone;
        };
        const auth = await authApi.registerGoogleSeller({
          idToken: pendingGoogleSignup.idToken,
          ownerPhone: normalizePhone(ownerKycData.phone),
          termsAccepted: true,
          documents: Object.fromEntries(
            DOCUMENT_TYPES.flatMap((docType) => {
              const fileUrl = documentUrls[docType];
              return fileUrl ? [[docType, fileUrl]] : [];
            })
          ),
          document_public_ids: Object.fromEntries(
            DOCUMENT_TYPES.flatMap((docType) => {
              const publicId = documentPublicIds[docType];
              return publicId ? [[docType, publicId]] : [];
            })
          ),
          shop: {
            name: shopData.shopName.trim(),
            category: CATEGORY_MAP[shopData.category] ?? shopData.category,
            phone: normalizePhone(shopData.phone || ownerKycData.phone),
            address: shopData.address.trim(),
            city: shopData.city.trim(),
            pincode: shopData.pincode.trim(),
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
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['seller', 'settings'] }),
          queryClient.invalidateQueries({ queryKey: ['shops'] }),
        ]);
        router.push('/seller-verification?submitted=1');
      } catch (err) {
        setSubmitError(
          err instanceof Error ? err.message : 'Unable to submit application. Please try again.'
        );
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

      const uploadResults = await Promise.all(
        DOCUMENT_TYPES.flatMap((docType) => {
          const file = documentFiles[docType];
          if (!file) return [];
          return [
            uploadVerification(docType, file).then(
              () => null,
              () => docType
            ),
          ];
        })
      );
      await queryClient.invalidateQueries({ queryKey: ['seller', 'settings'] });
      const uploadsFailed = uploadResults.some(Boolean);
      router.push(
        uploadsFailed
          ? '/seller-verification?submitted=1&documentsPending=1'
          : '/seller-verification?submitted=1'
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit application. Please try again.'
      );
    }
  };

  // suppress unused variable warning — subscriptionStatus used for context only
  void subscriptionStatus;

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

      {/* Step Views */}
      {currentStep === 1 && (
        <Step1ShopDetails
          data={shopData}
          onChange={handleUpdateShop}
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
          onChange={handleUpdateKyc}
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
          onChange={handleUpdateBank}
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
            // Map old step numbers (1,2,3) to new (1,2,4) since subscription is step 3
            if (step === 3) setCurrentStep(4);
            else setCurrentStep(step);
          }}
          onSubmit={handleSubmitAll}
          onBack={() => setCurrentStep(4)}
          isSubmitting={
            createShop.isPending || isSubmittingGoogleSignup || hasDocumentUploadInProgress
          }
          error={submitError}
        />
      )}
    </div>
  );
}
