'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  Ban,
  RotateCcw,
  Eye,
  X,
} from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeaderNav from './AdminHeaderNav';
import { useAdminUsers, useToggleBanUser } from '@/lib/hooks/useAdmin';
import type { User } from '@/lib/api/types';

interface UserRecord {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  phone: string;
  email: string;
  role: 'Shopper' | 'Seller' | 'Admin';
  joinedDate: string;
  status: 'Active' | 'Blocked';
}

export default function AdminUsersView() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'sellers' | 'blocked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const query = useDeferredValue(searchQuery.trim());
  const params = {
    role: activeTab === 'sellers' ? 'seller' : undefined,
    status: activeTab === 'blocked' ? 'blocked' as const : undefined,
    q: query || undefined,
    page: currentPage,
    limit: 20,
  };
  const { data: userPage, isLoading, isError, error, refetch } = useAdminUsers(params);
  const { data: allUsersCount } = useAdminUsers({ page: 1, limit: 1 });
  const { data: sellerCount } = useAdminUsers({ role: 'seller', page: 1, limit: 1 });
  const { data: blockedCount } = useAdminUsers({ status: 'blocked', page: 1, limit: 1 });
  const toggleBanMutation = useToggleBanUser();
  const users: UserRecord[] = useMemo(
    () =>
      (userPage?.users ?? []).map((user: User) => ({
        id: user.id,
        name: user.name,
        initials: user.name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0].toUpperCase())
          .join(''),
        avatarBg: 'bg-emerald-600',
        phone: user.phone || '—',
        email: user.email || '—',
        role: user.role === 'seller' ? 'Seller' : user.role === 'admin' ? 'Admin' : 'Shopper',
        joinedDate: new Date(user.created_at).toLocaleDateString('en-IN', {
          month: 'short',
          year: 'numeric',
        }),
        status: user.is_active ? 'Active' : 'Blocked',
      })),
    [userPage]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggleBlock = async (user: UserRecord) => {
    try {
      const result = await toggleBanMutation.mutateAsync(user.id);
      showToast(`${user.name} is now ${result.is_active ? 'active' : 'blocked'}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update user access.');
    }
  };

  const totalPages = userPage?.meta.totalPages ?? 1;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex antialiased">
      {/* Sidebar */}
      <AdminSidebar
        activeTab="users"
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AdminHeaderNav onOpenSidebar={() => setMobileSidebarOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                Users
              </h1>
              <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
                Shoppers & sellers registered on Bazaario
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600 bg-white border border-gray-200/80 px-3 py-1.5 rounded-xl shadow-2xs">
                {allUsersCount?.meta.total ?? '—'} users
              </span>
              <span className="text-xs font-bold text-slate-600 bg-white border border-gray-200/80 px-3 py-1.5 rounded-xl shadow-2xs">
                {sellerCount?.meta.total ?? '—'} sellers
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 block mb-1">
                Total Users
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-black text-slate-900">{allUsersCount?.meta.total ?? '—'}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 block mb-1">
                Sellers
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-black text-slate-900">{sellerCount?.meta.total ?? '—'}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 block mb-1">
                Blocked
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-black text-rose-500">{blockedCount?.meta.total ?? '—'}</span>
              </div>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setActiveTab('all');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'all'
                    ? 'bg-[#064e3b] text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-gray-200/80 hover:bg-slate-50'
                }`}
              >
                All users ({allUsersCount?.meta.total ?? '—'})
              </button>
              <button
                onClick={() => {
                  setActiveTab('sellers');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'sellers'
                    ? 'bg-[#064e3b] text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-gray-200/80 hover:bg-slate-50'
                }`}
              >
                Sellers ({sellerCount?.meta.total ?? '—'})
              </button>
              <button
                onClick={() => {
                  setActiveTab('blocked');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'blocked'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50'
                }`}
              >
                Blocked ({blockedCount?.meta.total ?? '—'})
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by name, phone..."
                className="w-full bg-white border border-gray-200/80 rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#10b981]/20"
              />
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] font-black uppercase text-slate-400 bg-slate-50/50">
                    <th className="py-3 px-4">USER</th>
                    <th className="py-3 px-4">PHONE</th>
                    <th className="py-3 px-4">ROLE</th>
                    <th className="py-3 px-4">JOINED</th>
                    <th className="py-3 px-4">STATUS</th>
                    <th className="py-3 px-4 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-slate-800">
                  {isLoading ? (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-500">Loading users...</td></tr>
                  ) : isError ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-rose-700">
                        {error instanceof Error ? error.message : 'Could not load users.'}{' '}
                        <button type="button" onClick={() => refetch()} className="font-bold underline">Try again</button>
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-500">No users match these filters.</td></tr>
                  ) : users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/60 transition">
                      {/* User */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-7 h-7 rounded-full ${user.avatarBg} text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs`}
                          >
                            {user.initials}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">
                              {user.name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="py-3 px-4 font-medium text-slate-600">
                        {user.phone}
                      </td>

                      {/* Role */}
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                            user.role === 'Seller'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>

                      {/* Joined */}
                      <td className="py-3 px-4 text-slate-500 font-medium">
                        {user.joinedDate}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            user.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                              : 'bg-rose-50 text-rose-700 border border-rose-200/80'
                          }`}
                        >
                          {user.status}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                            title="View user details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {user.role !== 'Admin' && (
                            <button
                              onClick={() => void handleToggleBlock(user)}
                              disabled={toggleBanMutation.isPending}
                              className={`p-1.5 rounded-lg transition disabled:opacity-50 ${
                                user.status === 'Active'
                                  ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                  : 'text-rose-500 hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title={user.status === 'Active' ? 'Block user' : 'Unblock user'}
                            >
                              {user.status === 'Active' ? (
                                <Ban className="w-3.5 h-3.5" />
                              ) : (
                                <RotateCcw className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-xs text-slate-500">
              <span>Page {userPage?.meta.page ?? currentPage} of {totalPages}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() => setCurrentPage((page) => page - 1)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 font-bold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages || isLoading}
                  onClick={() => setCurrentPage((page) => page + 1)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 font-bold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* User Details Drawer Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-2xs">
          <div className="w-full max-w-md bg-white h-full shadow-2xl p-6 space-y-6 overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <h3 className="text-base font-black text-slate-900">User Profile</h3>
              <button
                onClick={() => setSelectedUser(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl ${selectedUser.avatarBg} text-white font-black text-xl flex items-center justify-center`}
              >
                {selectedUser.initials}
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">
                  {selectedUser.name}
                </h4>
                <p className="text-xs text-slate-500">{selectedUser.email}</p>
                <span className="inline-block mt-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                  {selectedUser.role}
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs bg-slate-50 rounded-xl p-4 border border-slate-100">
              <div className="flex justify-between">
                <span className="text-slate-500">Phone:</span>
                <span className="font-bold text-slate-900">{selectedUser.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Joined:</span>
                <span className="font-bold text-slate-900">{selectedUser.joinedDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="font-bold text-slate-900">{selectedUser.status}</span>
              </div>
            </div>

            <div className="space-y-2 pt-4">
              <button
                onClick={() => {
                  void handleToggleBlock(selectedUser);
                  if (selectedUser.role !== 'Admin') setSelectedUser(null);
                }}
                disabled={selectedUser.role === 'Admin' || toggleBanMutation.isPending}
                className={`w-full py-2.5 rounded-xl text-xs font-black transition ${
                  selectedUser.status === 'Active'
                    ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                } disabled:opacity-50`}
              >
                {selectedUser.role === 'Admin'
                  ? 'Admin accounts cannot be changed here'
                  : selectedUser.status === 'Active'
                    ? 'Block this user'
                    : 'Restore active access'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

