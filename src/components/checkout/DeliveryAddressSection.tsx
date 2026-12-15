'use client';

import React, { useState } from 'react';
import { Phone, Plus, X } from 'lucide-react';
import { useAddAddress } from '@/lib/hooks/useUsers';
import { useAuthStore } from '@/lib/store/authStore';
import type { Address as ApiAddress } from '@/lib/api/types';

export interface DisplayAddress {
  id: string;
  label: string;
  name: string;
  addressLines: string[];
  phone: string;
  raw?: ApiAddress;
}

interface DeliveryAddressSectionProps {
  addresses?: ApiAddress[];
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  deliveryInstructions: string;
  onInstructionsChange: (val: string) => void;
}

export default function DeliveryAddressSection({
  addresses,
  selectedAddressId,
  onSelectAddress,
  deliveryInstructions,
  onInstructionsChange,
}: DeliveryAddressSectionProps) {
  const { user, isAuthenticated } = useAuthStore();
  const addAddressMutation = useAddAddress();
  const [showAddForm, setShowAddForm] = useState(false);
  const [label, setLabel] = useState('Home');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  const displayAddresses: DisplayAddress[] =
    addresses && addresses.length > 0
      ? addresses.map((a) => ({
          id: a.id,
          label: (a.label || 'HOME').toUpperCase(),
          name: user?.name || 'Customer',
          addressLines: [a.address_line, `${a.city} ${a.pincode}`],
          phone: user?.phone ? `+91 ${user.phone}` : 'Phone not provided',
          raw: a,
        }))
      : [];

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressLine.trim() || !isAuthenticated) return;
    setSaveError(null);
    try {
      const created = await addAddressMutation.mutateAsync({
        label,
        address_line: addressLine.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        is_default: displayAddresses.length === 0,
      });
      onSelectAddress(created.id);
      setAddressLine('');
      setShowAddForm(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Address could not be saved.');
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-2xs">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-[#059669] text-white text-xs font-bold flex items-center justify-center">
            1
          </span>
          <h2 className="text-base font-bold text-gray-900 tracking-tight">Delivery address</h2>
        </div>
        {isAuthenticated && (
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#059669] hover:text-[#047857] transition cursor-pointer"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
            <span>{showAddForm ? 'Cancel' : 'Add new'}</span>
          </button>
        )}
      </div>

      {showAddForm && (
        <form onSubmit={handleSaveAddress} className="mb-5 p-4 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-3">
          {saveError && <p className="text-xs font-medium text-rose-700" role="alert">{saveError}</p>}
          <div className="grid grid-cols-3 gap-2">
            {['Home', 'Work', 'Other'].map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLabel(l)}
                className={`py-1.5 rounded-lg text-xs font-bold border ${
                  label === l ? 'bg-[#059669] text-white border-[#059669]' : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <input
            type="text"
            required
            placeholder="Flat / Building / Street"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-emerald-600"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-emerald-600"
            />
            <input
              type="text"
              required
              placeholder="Pincode"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-emerald-600"
            />
          </div>
          <button
            type="submit"
            disabled={addAddressMutation.isPending}
            className="bg-[#059669] text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-[#047857]"
          >
            {addAddressMutation.isPending ? 'Saving...' : 'Save Address'}
          </button>
        </form>
      )}

      {displayAddresses.length === 0 && !showAddForm && (
        <p className="mb-4 rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center text-sm text-gray-500">
          No saved delivery address. Add an address to continue.
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {displayAddresses.map((addr) => {
          const isSelected = addr.id === selectedAddressId || (selectedAddressId === 'home' && displayAddresses[0]?.id === addr.id);
          return (
            <div
              key={addr.id}
              onClick={() => onSelectAddress(addr.id)}
              className={`relative cursor-pointer rounded-xl p-4 transition border ${
                isSelected ? 'border-2 border-[#059669] bg-white shadow-2xs' : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded ${
                    isSelected ? 'bg-[#064e3b] text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {addr.label}
                </span>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center transition ${
                    isSelected ? 'border-[#059669]' : 'border-gray-300'
                  }`}
                >
                  {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-[#059669]" />}
                </div>
              </div>
              <p className="text-sm font-bold text-gray-900 mb-1">{addr.name}</p>
              <div className="text-xs text-gray-500 leading-relaxed mb-3">
                {addr.addressLines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                <Phone className="w-3.5 h-3.5 text-gray-400" />
                <span>{addr.phone}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <input
          type="text"
          value={deliveryInstructions}
          onChange={(e) => onInstructionsChange(e.target.value)}
          placeholder="Add delivery instructions (e.g., call at gate, leave with security)"
          className="w-full px-3.5 py-2.5 text-xs border border-gray-200 rounded-xl bg-gray-50/40 focus:outline-none focus:border-[#059669] focus:bg-white transition text-gray-900 placeholder-gray-400"
        />
      </div>
    </section>
  );
}
