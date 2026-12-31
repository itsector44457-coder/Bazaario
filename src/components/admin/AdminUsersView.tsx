'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  Search, Eye, Ban, RotateCcw, Trash2, X, CheckCircle2,
  AlertTriangle, User as UserIcon, Store, ShoppingBag,
  KeyRound, CreditCard, Package,
} from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeaderNav from './AdminHeaderNav';
import {
  useAdminUsers, useToggleBanUser, useAdminUserDetail, useDeleteUser, useConvertUserToSeller,
} from '@/lib/hooks/useAdmin';

type RoleTab = 'all' | 'shopper' | 'seller' | 'blocked';

function roleBadge(role: string) {
  if (role === 'seller') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (role === 'admin') return 'bg-purple-50 text-purple-700 border border-purple-200';
  return 'bg-gray-100 text-gray-600';
}

function statusBadge(isActive: boolean) {
  return isActive
    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
    : 'bg-rose-50 text-rose-700 border border-rose-200';
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');
}

function avatarBg(role: string) {
  if (role === 'seller') return '#1d4ed8';
  if (role === 'admin') return '#7c3aed';
  return '#059669';
}

export default function AdminUsersView() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<RoleTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [confirmConvert, setConfirmConvert] = useState<{ id: string; name: string } | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const deferredQuery = useDeferredValue(searchQuery.trim());

  const params = {
    role: activeTab === 'shopper' ? 'shopper' : activeTab === 'seller' ? 'seller' : undefined,
    status: activeTab === 'blocked' ? 'blocked' as const : undefined,
    q: deferredQuery || undefined,
    page: currentPage,
    limit: 25,
  };

  const { data: userPage, isLoading, isError, error, refetch } = useAdminUsers(params);
  const { data: allCount } = useAdminUsers({ page: 1, limit: 1 });
  const { data: shopperCount } = useAdminUsers({ role: 'shopper', page: 1, limit: 1 });
  const { data: sellerCount } = useAdminUsers({ role: 'seller', page: 1, limit: 1 });
  const { data: blockedCount } = useAdminUsers({ status: 'blocked', page: 1, limit: 1 });

  const { data: userDetail, isLoading: detailLoading } = useAdminUserDetail(selectedUserId);
  const toggleBanMutation = useToggleBanUser();
  const deleteMutation = useDeleteUser();
  const convertMutation = useConvertUserToSeller();

  const users = useMemo(() => userPage?.users ?? [], [userPage]);
  const totalPages = userPage?.meta.totalPages ?? 1;

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleToggleBan = async (userId: string, name: string) => {
    try {
      const res = await toggleBanMutation.mutateAsync(userId) as { is_active: boolean };
      showToast(`${name} is now ${res.is_active ? 'active' : 'blocked'}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update user.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteMutation.mutateAsync(confirmDelete.id);
      showToast(`${confirmDelete.name} has been deleted.`);
      setConfirmDelete(null);
      setSelectedUserId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete user.', 'error');
      setConfirmDelete(null);
    }
  };

  const handleConvert = async () => {
    if (!confirmConvert) return;
    try {
      await convertMutation.mutateAsync(confirmConvert.id);
      showToast(`${confirmConvert.name} is now a Seller. Login email with temporary password sent.`);
      setConfirmConvert(null);
      setSelectedUserId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to convert user.', 'error');
      setConfirmConvert(null);
    }
  };

  const detail = userDetail as Record<string, any> | undefined;

  // Helper to safely extract string from detail
  const ds = (key: string, fallback = '—') => String((detail?.[key] ?? fallback));
  const db = (key: string) => Boolean(detail?.[key]);

  const tabs: { key: RoleTab; label: string; count?: number }[] = [
    { key: 'all', label: 'All', count: allCount?.meta.total },
    { key: 'shopper', label: 'Shoppers', count: shopperCount?.meta.total },
    { key: 'seller', label: 'Sellers', count: sellerCount?.meta.total },
    { key: 'blocked', label: 'Blocked', count: blockedCount?.meta.total },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex antialiased">
      <AdminSidebar activeTab="users" isOpenMobile={mobileSidebarOpen} onCloseMobile={() => setMobileSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeaderNav onOpenSidebar={() => setMobileSidebarOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {/* Header */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Users</h1>
            <p className="text-xs text-slate-500 mt-0.5">All shoppers and sellers on Bazaario</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total users', value: allCount?.meta.total, icon: UserIcon, color: '#059669' },
              { label: 'Shoppers', value: shopperCount?.meta.total, icon: ShoppingBag, color: '#059669' },
              { label: 'Sellers', value: sellerCount?.meta.total, icon: Store, color: '#1d4ed8' },
              { label: 'Blocked', value: blockedCount?.meta.total, icon: Ban, color: '#dc2626' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-2xs flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: color + '15' }}>
                  <Icon className="w-4.5 h-4.5" style={{ color }} />
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-semibold">{label}</p>
                  <p className="text-xl font-black text-slate-900">{value ?? '—'}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => { setActiveTab(tab.key); setCurrentPage(1); }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    activeTab === tab.key
                      ? tab.key === 'blocked' ? 'bg-rose-600 text-white' : 'bg-[#064e3b] text-white'
                      : tab.key === 'blocked' ? 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50' : 'bg-white text-slate-600 border border-gray-200 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                  {tab.count !== undefined && (
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${activeTab === tab.key ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Search name, email, phone…"
                className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/10"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-100 bg-slate-50/60">
                  <tr className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">USER</th>
                    <th className="py-3 px-4">CONTACT</th>
                    <th className="py-3 px-4">ROLE</th>
                    <th className="py-3 px-4">JOINED</th>
                    <th className="py-3 px-4">STATUS</th>
                    <th className="py-3 px-4 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 6 }).map((__, j) => (
                          <td key={j} className="py-3.5 px-4"><div className="h-4 bg-gray-100 rounded-lg animate-pulse" /></td>
                        ))}
                      </tr>
                    ))
                  ) : isError ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center">
                        <p className="text-rose-600 font-semibold text-xs">{error instanceof Error ? error.message : 'Failed to load users.'}</p>
                        <button type="button" onClick={() => void refetch()} className="mt-2 text-xs font-bold text-[#059669] hover:underline">Retry</button>
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr><td colSpan={6} className="py-10 text-center text-slate-400 text-xs font-semibold">No users match these filters.</td></tr>
                  ) : (
                    users.map((u) => {
                      const raw = u as unknown as Record<string, unknown>;
                      const id = String(raw.id ?? '');
                      const name = String(raw.name ?? 'Unknown');
                      const email = String(raw.email ?? '');
                      const phone = String(raw.phone ?? '');
                      const role = String(raw.role ?? 'shopper');
                      const isActive = Boolean(raw.is_active);
                      const created = raw.created_at ? new Date(raw.created_at as string).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
                      const shopName = raw.shop_name ? String(raw.shop_name) : null;
                      const shopStatus = raw.shop_status ? String(raw.shop_status) : null;
                      const mustChange = Boolean(raw.must_change_password);
                      const sellerRequestedAt = raw.seller_requested_at ? String(raw.seller_requested_at) : null;

                      return (
                        <tr key={id} className="hover:bg-slate-50/50 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-black shrink-0"
                                style={{ backgroundColor: avatarBg(role) }}
                              >
                                {initials(name) || <UserIcon className="w-4 h-4" />}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 truncate">{name}</p>
                                {shopName && <p className="text-[10px] text-blue-600 font-semibold truncate">{shopName}</p>}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-slate-600 font-medium truncate">{email || '—'}</p>
                            <p className="text-[11px] text-slate-400">{phone || '—'}</p>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md capitalize ${roleBadge(role)}`}>
                              {role}
                            </span>
                            {shopStatus && (
                              <span className={`ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded capitalize ${
                                shopStatus === 'approved' ? 'text-emerald-600 bg-emerald-50' :
                                shopStatus === 'pending' ? 'text-amber-600 bg-amber-50' :
                                'text-rose-600 bg-rose-50'
                              }`}>{shopStatus}</span>
                            )}
                            {mustChange && (
                              <span className="ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700" title="Must change password">
                                🔑 temp
                              </span>
                            )}
                            {role === 'shopper' && sellerRequestedAt && (
                              <span className="ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800" title={`Seller conversion requested on ${new Date(sellerRequestedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}>
                                Seller requested
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-500 font-medium">{created}</td>
                          <td className="py-3 px-4">
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${statusBadge(isActive)}`}>
                              {isActive ? 'Active' : 'Blocked'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedUserId(id)}
                                title="View full detail"
                                className="p-1.5 text-slate-400 hover:text-[#059669] hover:bg-emerald-50 rounded-lg transition"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {role !== 'admin' && (
                                <>
                                  {role === 'shopper' && (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmConvert({ id, name })}
                                      disabled={convertMutation.isPending}
                                      title="Convert to Seller"
                                      className="p-1.5 text-slate-400 hover:text-[#059669] hover:bg-emerald-50 rounded-lg transition disabled:opacity-50"
                                    >
                                      <Store className="w-4 h-4" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleBan(id, name)}
                                    disabled={toggleBanMutation.isPending}
                                    title={isActive ? 'Block user' : 'Unblock user'}
                                    className={`p-1.5 rounded-lg transition disabled:opacity-50 ${isActive ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50' : 'text-rose-500 hover:text-emerald-600 hover:bg-emerald-50'}`}
                                  >
                                    {isActive ? <Ban className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDelete({ id, name })}
                                    title="Delete user"
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-xs text-slate-500">
              <span>Page {currentPage} of {totalPages} · {userPage?.meta.total ?? 0} total</span>
              <div className="flex gap-2">
                <button type="button" disabled={currentPage <= 1 || isLoading} onClick={() => setCurrentPage(p => p - 1)} className="px-3 py-1.5 rounded-xl border border-gray-200 font-bold disabled:opacity-40 hover:bg-slate-50 transition">← Prev</button>
                <button type="button" disabled={currentPage >= totalPages || isLoading} onClick={() => setCurrentPage(p => p + 1)} className="px-3 py-1.5 rounded-xl border border-gray-200 font-bold disabled:opacity-40 hover:bg-slate-50 transition">Next →</button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ── User Detail Drawer ───────────────────────────────────────────── */}
      {selectedUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs" onClick={() => setSelectedUserId(null)}>
          <div className="relative w-full max-w-lg bg-white h-full shadow-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <h3 className="font-black text-gray-950">User Detail</h3>
              <button type="button" onClick={() => setSelectedUserId(null)} className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="p-8 space-y-4">
                {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-10 bg-gray-100 rounded-xl animate-pulse" />)}
              </div>
            ) : !detail ? (
              <div className="p-8 text-center text-gray-500 text-sm">Could not load user details.</div>
            ) : (
              <div className="p-6 space-y-6">
                {/* Avatar + Name */}
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-black shrink-0"
                    style={{ backgroundColor: avatarBg(String(detail.role ?? 'shopper')) }}
                  >
                    {ds('name', 'Unknown')}
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-gray-950">{ds('name')}</h4>
                    <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full capitalize ${roleBadge(ds('role'))}`}>
                      {ds('role')}
                    </span>
                    {db('must_change_password') && (
                      <span className="ml-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        🔑 Temp password active
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-gray-500">
                    <KeyRound className="w-3.5 h-3.5" />Account Info
                  </div>
                  <div className="bg-gray-50 rounded-2xl border border-gray-100 p-3 space-y-2">
                    <Row label="ID" value={ds('id')} mono />
                    <Row label="Email" value={ds('email')} />
                    <Row label="Phone" value={ds('phone')} />
                    <Row label="Joined" value={detail?.created_at ? new Date(String(detail.created_at)).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'} />
                    <Row label="Status" value={
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadge(db('is_active'))}`}>
                        {db('is_active') ? 'Active' : 'Blocked'}
                      </span>
                    } />
                    <Row label="Email verified" value={db('email_verified') ? '✅ Yes' : '❌ No'} />
                    <Row label="Google linked" value={detail?.google_id ? '✅ Yes' : '—'} />
                    <Row label="Must change password" value={db('must_change_password') ? '⚠️ Yes (temp password pending)' : '✅ No'} />
                  </div>
                </div>

                {/* Shop Info (sellers) */}
                {detail?.shop_id && (
                  <AccountSection title="Shop" icon={<Store className="w-3.5 h-3.5" />}>
                    <Row label="Shop name" value={ds('shop_name')} />
                    <Row label="City" value={ds('shop_city')} />
                    <Row label="Shop status" value={
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded capitalize ${
                        detail?.shop_status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                        detail?.shop_status === 'pending' ? 'bg-amber-50 text-amber-700' :
                        'bg-rose-50 text-rose-700'
                      }`}>{ds('shop_status')}</span>
                    } />
                    <Row label="Commission" value={detail?.shop_commission_rate ? `${String(detail.shop_commission_rate)}%` : '—'} />
                    <Row label="Subscription" value={db('shop_subscription_active') ? '✅ Active' : '❌ Not paid'} />
                    <Row label="Shop created" value={detail?.shop_created_at ? new Date(String(detail.shop_created_at)).toLocaleDateString('en-IN') : '—'} />
                  </AccountSection>
                )}

                {/* Password Activity */}
                <AccountSection title="Password Activity" icon={<KeyRound className="w-3.5 h-3.5" />}>
                  {(detail?.password_activity as unknown[])?.length ? (
                    <div className="space-y-2">
                      {(detail.password_activity as Array<Record<string, unknown>>).map((entry, idx) => (
                        <div key={idx} className="flex items-start justify-between text-xs bg-gray-50 rounded-xl px-3 py-2">
                          <div>
                            <span className={`font-bold capitalize ${entry.action === 'temp_password_issued' ? 'text-amber-700' : 'text-gray-800'}`}>
                              {String(entry.action ?? '').replace(/_/g, ' ')}
                            </span>
                            {entry.ip_address ? <span className="text-gray-400 ml-2">· {String(entry.ip_address)}</span> : null}
                          </div>
                          <span className="text-gray-400 text-[10px] shrink-0 ml-2">
                            {entry.created_at ? new Date(entry.created_at as string).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">No password activity logged yet.</p>
                  )}
                </AccountSection>

                {/* Recent Orders */}
                {(detail?.recent_orders as unknown[])?.length ? (
                  <AccountSection title="Recent Orders" icon={<Package className="w-3.5 h-3.5" />}>
                    <div className="space-y-2">
                      {(detail.recent_orders as Array<Record<string, unknown>>).map((o) => (
                        <div key={String(o.id)} className="flex items-center justify-between text-xs bg-gray-50 rounded-xl px-3 py-2">
                          <div>
                            <span className="font-bold text-gray-900">#{String(o.id).slice(0, 8).toUpperCase()}</span>
                            <span className={`ml-2 capitalize text-[10px] font-semibold ${o.status === 'delivered' ? 'text-emerald-600' : o.status === 'cancelled' ? 'text-rose-500' : 'text-amber-600'}`}>
                              {String(o.status).replace(/_/g, ' ')}
                            </span>
                          </div>
                          <span className="font-black text-gray-950">₹{Number(o.total).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  </AccountSection>
                ) : null}

                {/* Subscriptions */}
                {(detail?.subscriptions as unknown[])?.length ? (
                  <AccountSection title="Subscriptions" icon={<CreditCard className="w-3.5 h-3.5" />}>
                    {(detail.subscriptions as Array<Record<string, unknown>>).map((s) => (
                      <div key={String(s.id)} className="text-xs bg-gray-50 rounded-xl px-3 py-2 space-y-1">
                        <Row label="Plan" value={String(s.plan_name ?? '—')} />
                        <Row label="Amount" value={`₹${Number(s.amount).toLocaleString('en-IN')}`} />
                        <Row label="Status" value={
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${s.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {String(s.status)}
                          </span>
                        } />
                        <Row label="Txn ID" value={String(s.razorpay_order_id ?? '—')} mono />
                        <Row label="Date" value={s.created_at ? new Date(s.created_at as string).toLocaleDateString('en-IN') : '—'} />
                      </div>
                    ))}
                  </AccountSection>
                ) : null}

                {/* Actions */}
                {String(detail?.role) !== 'admin' && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => void handleToggleBan(String(detail.id), String(detail.name))}
                      disabled={toggleBanMutation.isPending}
                      className={`w-full py-3 rounded-2xl text-xs font-black transition disabled:opacity-50 ${
                        Boolean(detail.is_active)
                          ? 'bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {db('is_active') ? '🚫 Block this user' : '✅ Restore access'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ id: ds('id'), name: ds('name') })}
                      className="w-full py-3 rounded-2xl text-xs font-black bg-rose-600 text-white hover:bg-rose-700 transition flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" /> Delete user permanently
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal ─────────────────────────────────────────── */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h4 className="font-black text-gray-950">Delete user?</h4>
                <p className="text-xs text-gray-500 mt-0.5">This will permanently delete the user and all their data.</p>
              </div>
            </div>
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-xs text-rose-700 font-semibold">
              ⚠️ Deleting <strong>{confirmDelete.name}</strong> cannot be undone. Their name, email and phone will be removed from the database.
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={deleteMutation.isPending}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-black hover:bg-rose-700 transition disabled:opacity-60"
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmConvert && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center">
                <Store className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h4 className="font-black text-gray-950">Convert to Seller?</h4>
                <p className="text-xs text-gray-500 mt-0.5">Turn this Shopper account into a Seller account.</p>
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-xs text-emerald-800 font-semibold space-y-1.5">
              <p>Converting <strong>{confirmConvert.name}</strong> will:</p>
              <ul className="list-disc pl-4 space-y-1 font-medium">
                <li>Change the role to <strong>Seller</strong> and log out all current sessions</li>
                <li>Email the login credentials with a temporary password (a new password must be set on first login)</li>
                <li>Take them to the full shop registration form to complete their shop details</li>
                <li>After you approve the shop, they receive the usual approval email</li>
              </ul>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmConvert(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConvert()}
                disabled={convertMutation.isPending}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black hover:bg-emerald-700 transition disabled:opacity-60"
              >
                {convertMutation.isPending ? 'Converting…' : 'Yes, convert to seller'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ───────────────────────────────────────────────────────── */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-[70] text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 ${toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-900'}`}>
          {toast.type === 'error' ? <AlertTriangle className="w-4 h-4 text-rose-200" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}

// ── Helper sub-components ─────────────────────────────────────────────────────
function AccountSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-gray-500">
        {icon}{title}
      </div>
      <div className="bg-gray-50 rounded-2xl border border-gray-100 p-3 space-y-2">
        {children}
      </div>
    </div>
  );
}

function Row({ label, value, mono = false }: { label: React.ReactNode; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-2 text-xs">
      <span className="text-gray-500 font-medium shrink-0">{label}</span>
      <span className={`text-gray-900 font-semibold text-right break-all ${mono ? 'font-mono text-[10px]' : ''}`}>{value}</span>
    </div>
  );
}
