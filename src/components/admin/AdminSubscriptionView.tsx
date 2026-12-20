'use client';

import React, { useState } from 'react';
import { CreditCard, PlusCircle, Edit2, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeaderNav from './AdminHeaderNav';
import {
  useAdminSubscriptionPlans,
  useAdminCreateSubscriptionPlan,
  useAdminUpdateSubscriptionPlan,
} from '@/lib/hooks/useAdmin';
import type { SubscriptionPlan } from '@/lib/api/types';

const formatCurrency = (v: number) =>
  `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

interface PlanFormData {
  name: string;
  price: string;
  billing_cycle: string;
  description: string;
  is_active: boolean;
}

const emptyForm: PlanFormData = {
  name: '',
  price: '999',
  billing_cycle: 'one_time',
  description: '',
  is_active: true,
};

export default function AdminSubscriptionView() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [form, setForm] = useState<PlanFormData>(emptyForm);

  const plansQuery = useAdminSubscriptionPlans();
  const createMutation = useAdminCreateSubscriptionPlan();
  const updateMutation = useAdminUpdateSubscriptionPlan();

  const showToast = (text: string, tone: 'ok' | 'err') => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 3000);
  };

  const startEdit = (plan: SubscriptionPlan) => {
    setEditingId(plan.id);
    setForm({
      name: plan.name,
      price: String(plan.price),
      billing_cycle: plan.billing_cycle,
      description: plan.description ?? '',
      is_active: plan.is_active,
    });
    setShowNewForm(false);
  };

  const startNew = () => {
    setShowNewForm(true);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSave = () => {
    const price = parseFloat(form.price);
    if (!form.name.trim() || isNaN(price) || price <= 0) {
      showToast('Name and a valid price (> 0) are required.', 'err');
      return;
    }
    if (editingId) {
      updateMutation.mutate(
        { id: editingId, data: { name: form.name, price, description: form.description, is_active: form.is_active } },
        {
          onSuccess: () => { showToast('Plan updated.', 'ok'); setEditingId(null); },
          onError: (e) => showToast(e instanceof Error ? e.message : 'Update failed.', 'err'),
        }
      );
    } else {
      createMutation.mutate(
        { name: form.name, price, billing_cycle: form.billing_cycle, description: form.description, is_active: form.is_active },
        {
          onSuccess: () => { showToast('Plan created.', 'ok'); setShowNewForm(false); },
          onError: (e) => showToast(e instanceof Error ? e.message : 'Create failed.', 'err'),
        }
      );
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar
        activeTab="subscription"
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <div className="flex flex-1 flex-col min-w-0">
        <AdminHeaderNav
          onOpenSidebar={() => setMobileSidebarOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black text-slate-900">Subscription Plans</h1>
              <p className="mt-1 text-sm text-slate-500">Set the seller onboarding subscription price and manage plans.</p>
            </div>
            <button
              type="button"
              onClick={startNew}
              className="flex items-center gap-2 rounded-2xl bg-[#059669] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#047857]"
            >
              <PlusCircle className="h-4 w-4" />
              Add plan
            </button>
          </div>

          {/* New plan form */}
          {showNewForm && (
            <div className="mb-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-xs">
              <h2 className="mb-4 text-sm font-bold text-slate-700">New subscription plan</h2>
              <PlanForm form={form} setForm={setForm} />
              <div className="mt-4 flex gap-3">
                <button type="button" onClick={() => setShowNewForm(false)} className="rounded-2xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50">Cancel</button>
                <button type="button" onClick={handleSave} disabled={isSaving} className="flex items-center gap-2 rounded-2xl bg-[#059669] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#047857] disabled:opacity-60">
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save plan
                </button>
              </div>
            </div>
          )}

          {/* Plans list */}
          {plansQuery.isLoading ? (
            <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[#059669]" /></div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(plansQuery.data ?? []).map((plan) => (
                <div key={plan.id} className="rounded-3xl border border-gray-100 bg-white p-5 shadow-xs">
                  {editingId === plan.id ? (
                    <>
                      <PlanForm form={form} setForm={setForm} />
                      <div className="mt-4 flex gap-3">
                        <button type="button" onClick={() => setEditingId(null)} className="rounded-2xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50">Cancel</button>
                        <button type="button" onClick={handleSave} disabled={isSaving} className="flex items-center gap-2 rounded-2xl bg-[#059669] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#047857] disabled:opacity-60">
                          {isSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                          Save
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4 text-[#059669]" />
                            <span className="text-sm font-bold text-slate-900">{plan.name}</span>
                          </div>
                          <p className="mt-1 text-2xl font-black text-[#059669]">{formatCurrency(plan.price)}</p>
                          <p className="text-xs text-slate-500">{plan.billing_cycle === 'one_time' ? 'One-time' : plan.billing_cycle}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {plan.is_active
                            ? <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Active</span>
                            : <span className="flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold text-gray-500"><XCircle className="h-3 w-3" /> Inactive</span>
                          }
                        </div>
                      </div>
                      {plan.description && <p className="mt-3 text-xs text-slate-500">{plan.description}</p>}
                      <button
                        type="button"
                        onClick={() => startEdit(plan)}
                        className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[#059669] hover:text-[#047857]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        Edit plan
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 rounded-2xl px-5 py-3 text-sm font-semibold shadow-lg transition ${
          toast.tone === 'ok' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}

function PlanForm({
  form,
  setForm,
}: {
  form: PlanFormData;
  setForm: React.Dispatch<React.SetStateAction<PlanFormData>>;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">Plan name</label>
        <input
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="Bazaario Seller Plan"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">Price (₹)</label>
        <input
          type="number"
          min="1"
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
          value={form.price}
          onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
          placeholder="999"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">Billing cycle</label>
        <select
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
          value={form.billing_cycle}
          onChange={(e) => setForm((p) => ({ ...p, billing_cycle: e.target.value }))}
        >
          <option value="one_time">One-time</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>
      <div className="flex items-center gap-3">
        <label className="text-xs font-semibold text-slate-600">Active</label>
        <button
          type="button"
          onClick={() => setForm((p) => ({ ...p, is_active: !p.is_active }))}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
            form.is_active ? 'bg-[#059669]' : 'bg-gray-200'
          }`}
        >
          <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
            form.is_active ? 'translate-x-6' : 'translate-x-1'
          }`} />
        </button>
      </div>
      <div className="sm:col-span-2">
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">Description</label>
        <textarea
          className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
          rows={2}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="One-time seller onboarding fee"
        />
      </div>
    </div>
  );
}
