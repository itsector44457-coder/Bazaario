'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { MessageSquare, Search } from 'lucide-react';

export interface SellerInboxConversation {
  /** Customer user id */
  id: string;
  name: string;
  avatar?: string | null;
  lastMessage: string;
  timeLabel: string;
  unread: number;
}

interface SellerChatInboxSidebarProps {
  conversations: SellerInboxConversation[];
  activeId: string | null;
  onSelectConversation: (id: string) => void;
  loading?: boolean;
}

function Avatar({ name, avatar }: { name: string; avatar?: string | null }) {
  if (avatar) {
    return (
      <Image
        src={avatar}
        alt={name}
        width={44}
        height={44}
        className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-gray-200"
      />
    );
  }
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">
      {name.charAt(0)?.toUpperCase() ?? '?'}
    </span>
  );
}

export default function SellerChatInboxSidebar({
  conversations,
  activeId,
  onSelectConversation,
  loading = false,
}: SellerChatInboxSidebarProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unread, 0),
    [conversations]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter((c) => {
      if (tab === 'unread' && c.unread === 0) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.lastMessage.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [conversations, query, tab]);

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Header */}
      <div className="space-y-3 border-b border-gray-100 px-4 pb-3 pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold tracking-tight text-gray-900">Inbox</h2>
          {unreadTotal > 0 && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
              {unreadTotal} unread
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations…"
            className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2.5 pl-9 pr-3 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex gap-1.5">
          {(
            [
              { id: 'all', label: `All (${conversations.length})` },
              { id: 'unread', label: `Unread (${unreadTotal})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation list */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-1 p-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl p-2">
                <div className="h-11 w-11 animate-pulse rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-gray-200" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-gray-200" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
              <MessageSquare className="h-6 w-6" />
            </span>
            <p className="mt-4 text-sm font-bold text-gray-800">
              {conversations.length === 0 ? 'No conversations yet' : 'Nothing here'}
            </p>
            <p className="mt-1 max-w-[240px] text-[13px] font-medium leading-relaxed text-gray-400">
              {conversations.length === 0
                ? 'When customers message your store from the storefront, their chats will appear here.'
                : tab === 'unread'
                  ? 'You have no unread conversations.'
                  : 'No conversations match your search.'}
            </p>
          </div>
        ) : (
          <ul className="p-2">
            {visible.map((conv) => {
              const active = conv.id === activeId;
              return (
                <li key={conv.id}>
                  <button
                    type="button"
                    onClick={() => onSelectConversation(conv.id)}
                    className={`flex w-full items-start gap-3 rounded-xl px-2.5 py-3 text-left transition ${
                      active ? 'bg-emerald-50 ring-1 ring-emerald-100' : 'hover:bg-gray-50'
                    }`}
                  >
                    <Avatar name={conv.name} avatar={conv.avatar} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span
                          className={`truncate text-sm ${
                            conv.unread > 0 ? 'font-extrabold text-gray-900' : 'font-bold text-gray-800'
                          }`}
                        >
                          {conv.name}
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-gray-400">
                          {conv.timeLabel}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span
                          className={`min-w-0 flex-1 truncate text-[13px] ${
                            conv.unread > 0
                              ? 'font-semibold text-gray-700'
                              : 'font-medium text-gray-400'
                          }`}
                        >
                          {conv.lastMessage || 'Say hello'}
                        </span>
                        {conv.unread > 0 && (
                          <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[11px] font-bold leading-none text-white">
                            {conv.unread > 99 ? '99+' : conv.unread}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
