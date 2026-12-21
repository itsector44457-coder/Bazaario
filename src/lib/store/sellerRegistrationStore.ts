'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ShopDetailsFormData } from '@/components/seller-registration/Step1ShopDetails';
import type { OwnerKYCFormData } from '@/components/seller-registration/Step2OwnerKYC';
import type { BankDetailsFormData } from '@/components/seller-registration/Step3BankDetails';

interface SellerRegistrationState {
  currentStep: number;
  shopData: ShopDetailsFormData;
  kycData: OwnerKYCFormData;
  bankData: BankDetailsFormData;

  // Document upload URLs (persisted so PayU redirect doesn't lose them)
  documentUrls: Partial<Record<string, string>>;
  documentPublicIds: Partial<Record<string, string>>;

  // Actions
  setCurrentStep: (step: number) => void;
  updateShopData: (updates: Partial<ShopDetailsFormData>) => void;
  updateKycData: (updates: Partial<OwnerKYCFormData>) => void;
  updateBankData: (updates: Partial<BankDetailsFormData>) => void;
  setDocumentUrl: (docType: string, url: string) => void;
  setDocumentPublicId: (docType: string, publicId: string) => void;
  clearDocumentUrl: (docType: string) => void;
  clearAll: () => void;
}

const DEFAULT_SHOP: ShopDetailsFormData = {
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
};

const DEFAULT_KYC: OwnerKYCFormData = {
  ownerName: '',
  email: '',
  phone: '',
  panNumber: '',
  aadhaarNumber: '',
  gstin: '',
};

const DEFAULT_BANK: BankDetailsFormData = {
  accountNumber: '',
  confirmAccountNumber: '',
  ifscCode: '',
};

export const useSellerRegistrationStore = create<SellerRegistrationState>()(
  persist(
    (set) => ({
      currentStep: 1,
      shopData: DEFAULT_SHOP,
      kycData: DEFAULT_KYC,
      bankData: DEFAULT_BANK,
      documentUrls: {},
      documentPublicIds: {},

      setCurrentStep: (step) => set({ currentStep: step }),

      updateShopData: (updates) =>
        set((state) => ({ shopData: { ...state.shopData, ...updates } })),

      updateKycData: (updates) =>
        set((state) => ({ kycData: { ...state.kycData, ...updates } })),

      updateBankData: (updates) =>
        set((state) => ({ bankData: { ...state.bankData, ...updates } })),

      setDocumentUrl: (docType, url) =>
        set((state) => ({
          documentUrls: { ...state.documentUrls, [docType]: url },
        })),

      setDocumentPublicId: (docType, publicId) =>
        set((state) => ({
          documentPublicIds: { ...state.documentPublicIds, [docType]: publicId },
        })),

      clearDocumentUrl: (docType) =>
        set((state) => {
          const urls = { ...state.documentUrls };
          const ids = { ...state.documentPublicIds };
          delete urls[docType];
          delete ids[docType];
          return { documentUrls: urls, documentPublicIds: ids };
        }),

      clearAll: () =>
        set({
          currentStep: 1,
          shopData: DEFAULT_SHOP,
          kycData: DEFAULT_KYC,
          bankData: DEFAULT_BANK,
          documentUrls: {},
          documentPublicIds: {},
        }),
    }),
    {
      name: 'bazaario-seller-registration', // localStorage key
      storage: createJSONStorage(() => localStorage),
      // Documents files cannot be serialized — only URLs/IDs are persisted
      partialize: (state) => ({
        currentStep: state.currentStep,
        shopData: state.shopData,
        kycData: state.kycData,
        bankData: state.bankData,
        documentUrls: state.documentUrls,
        documentPublicIds: state.documentPublicIds,
      }),
    }
  )
);
