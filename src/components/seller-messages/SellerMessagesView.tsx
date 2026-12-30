'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardList,
  Loader2,
  MessageSquare,
  Package,
  PackagePlus,
  Search,
  Send,
  X,
} from 'lucide-react';
import SellerChatInboxSidebar, {
  type SellerInboxConversation,
} from './SellerChatInboxSidebar';
import SellerChatCustomerSidebar from './SellerChatCustomerSidebar';
import { useSellerProducts, useSellerSettings } from '@/lib/hooks/useSeller';
import {
  useConversations,
  useMarkMessagesRead,
  useMessages,
  useSendMessage,
} from '@/lib/hooks/useMessages';
import { useChatSocket } from '@/lib/hooks/useSocket';
import { useAuthStore } from '@/lib/store/authStore';
import type { Message } from '@/lib/api/types';

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const QUICK_REPLIES = [
  'Hello! Thanks for messaging us. How can we help you today?',
  'Please share your order ID and we will check on it right away.',
];

function formatListTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isToday) {
    return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  }
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

function formatDayLabel(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export default function SellerMessagesView() {
  const { data: shop } = useSellerSettings();
  const shopId = shop?.id ?? '';
  const myId = useAuthStore((s) => s.user?.id);

  const { data: conversationsData, isLoading: conversationsLoading } = useConversations();
  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productQuery, setProductQuery] = useState('');

  const scrollRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef<string | null>(null);

  // ── Conversations (real, from /messages/conversations) ─────────────────────
  const inboxConversations: SellerInboxConversation[] = useMemo(() => {
    const rows = (conversationsData ?? []).filter((c) => !shopId || c.shop_id === shopId);
    return rows
      .filter((c) => Boolean(c.other_user_id))
      .map((c) => ({
        id: c.other_user_id as string,
        name: c.other_name ?? 'Customer',
        avatar: c.other_avatar ?? null,
        lastMessage: c.last_message ?? '',
        timeLabel: c.created_at ? formatListTime(c.created_at) : '',
        unread: c.unread_count ?? 0,
      }));
  }, [conversationsData, shopId]);

  // Before any explicit selection, show the most recent conversation.
  const effectiveActiveId = activeCustomerId ?? inboxConversations[0]?.id ?? null;

  const activeConversation =
    inboxConversations.find((c) => c.id === effectiveActiveId) ?? null;

  // ── Thread (real) ──────────────────────────────────────────────────────────
  const { data: messagesData, isLoading: messagesLoading } = useMessages(
    shopId,
    effectiveActiveId ?? undefined
  );
  const sendMessage = useSendMessage(shopId, effectiveActiveId ?? undefined);
  const markRead = useMarkMessagesRead();
  const { typingUserId, emitTyping } = useChatSocket(
    shopId || undefined,
    effectiveActiveId ?? undefined
  );

  const messages: Message[] = useMemo(() => {
    const rows = [...(messagesData?.messages ?? [])];
    rows.sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
    return rows;
  }, [messagesData]);

  // Mark this thread as read when opened with unread messages.
  useEffect(() => {
    if (
      effectiveActiveId &&
      activeConversation &&
      activeConversation.unread > 0 &&
      shopId &&
      markedRef.current !== effectiveActiveId
    ) {
      markedRef.current = effectiveActiveId;
      markRead.mutate(shopId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveActiveId, activeConversation?.unread, shopId]);

  // Keep the thread scrolled to the latest message.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, effectiveActiveId, typingUserId]);

  const selectConversation = (id: string) => {
    setActiveCustomerId(id);
    setMobileChatOpen(true);
    markedRef.current = null;
  };

  const handleSend = () => {
    const content = draft.trim();
    if (!content || !shopId || sendMessage.isPending) return;
    sendMessage.mutate({ content });
    setDraft('');
  };

  const handleSendProduct = (productId: string, name: string, price: number) => {
    if (!shopId || sendMessage.isPending) return;
    const url = `${window.location.origin}/shop/${shopId}`;
    sendMessage.mutate({
      content: `Sharing a product from our store: ${name} — ${inr.format(price)}. You can view and order it here: ${url}`,
    });
    void productId;
    setProductModalOpen(false);
  };

  const { data: productsData, isLoading: productsLoading } = useSellerProducts({
    limit: 30,
    q: productQuery.trim() || undefined,
  });
  const shopProducts = productsData?.products ?? [];

  const customerTyping =
    typingUserId != null && myId != null && typingUserId !== myId && Boolean(activeCustomerId);

  return (
    <div className="flex h-full min-h-[560px] flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      {/* Inbox */}
      <div
        className={`${mobileChatOpen ? 'hidden sm:block' : 'block'} w-full shrink-0 border-r border-gray-100 sm:w-[320px]`}
      >
        <SellerChatInboxSidebar
          conversations={inboxConversations}
          activeId={effectiveActiveId}
          onSelectConversation={selectConversation}
          loading={conversationsLoading}
        />
      </div>

      {/* Chat thread */}
      <div
        className={`${mobileChatOpen ? 'flex' : 'hidden sm:flex'} min-w-0 flex-1 flex-col`}
      >
        {activeConversation ? (
          <>
            {/* Thread header */}
            <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => setMobileChatOpen(false)}
                aria-label="Back to inbox"
                className="rounded-lg p-1.5 text-gray-500 transition hover:bg-gray-100 sm:hidden"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              {activeConversation.avatar ? (
                <Image
                  src={activeConversation.avatar}
                  alt={activeConversation.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-cover ring-1 ring-gray-200"
                />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">
                  {activeConversation.name.charAt(0)?.toUpperCase() ?? '?'}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-gray-900">
                  {activeConversation.name}
                </p>
                <p className="text-xs font-medium text-gray-400">
                  {customerTyping ? (
                    <span className="font-semibold text-emerald-600">Typing…</span>
                  ) : (
                    'Customer'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProductModalOpen(true)}
                className="hidden items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-[13px] font-semibold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 sm:inline-flex"
              >
                <PackagePlus className="h-4 w-4" />
                Share product
              </button>
              <Link
                href="/seller/orders"
                aria-label="View orders"
                className="rounded-full border border-gray-200 p-2 text-gray-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              >
                <ClipboardList className="h-4 w-4" />
              </Link>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-gray-50/60 px-4 py-4 sm:px-5">
              {messagesLoading ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-gray-300" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-gray-300 ring-1 ring-gray-200">
                    <MessageSquare className="h-6 w-6" />
                  </span>
                  <p className="mt-4 text-sm font-bold text-gray-700">No messages yet</p>
                  <p className="mt-1 max-w-[260px] text-[13px] font-medium text-gray-400">
                    Say hello to {activeConversation.name} — replies appear here instantly.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {messages.map((msg, index) => {
                    const mine = msg.sender_id === myId;
                    const day = new Date(msg.created_at).toDateString();
                    const prevDay =
                      index > 0 ? new Date(messages[index - 1].created_at).toDateString() : null;
                    return (
                      <React.Fragment key={msg.id}>
                        {day !== prevDay && (
                          <div className="flex justify-center py-2">
                            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-gray-400 ring-1 ring-gray-200">
                              {formatDayLabel(msg.created_at)}
                            </span>
                          </div>
                        )}
                        <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[65%] ${
                              mine
                                ? 'rounded-br-md bg-emerald-600 text-white'
                                : 'rounded-bl-md bg-white text-gray-800 ring-1 ring-gray-200'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                              {msg.content}
                            </p>
                            <p
                              className={`mt-1 text-right text-[10px] font-semibold ${
                                mine ? 'text-emerald-100' : 'text-gray-400'
                              }`}
                            >
                              {formatMessageTime(msg.created_at)}
                            </p>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}

                  {customerTyping && (
                    <div className="flex justify-start pt-1">
                      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-3.5 py-3 ring-1 ring-gray-200">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400"
                            style={{ animationDelay: `${i * 150}ms` }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick replies */}
            <div className="flex flex-wrap gap-2 border-t border-gray-100 bg-white px-4 pt-3 sm:px-5">
              {QUICK_REPLIES.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  onClick={() => setDraft(reply)}
                  className="max-w-full truncate rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-emerald-50 hover:text-emerald-700"
                  title={reply}
                >
                  {reply}
                </button>
              ))}
            </div>

            {/* Composer */}
            <div className="bg-white px-4 pb-4 pt-2.5 sm:px-5">
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(true)}
                  aria-label="Share a product"
                  className="shrink-0 rounded-full border border-gray-200 p-2.5 text-gray-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 sm:hidden"
                >
                  <Package className="h-5 w-5" />
                </button>
                <textarea
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (shopId) emitTyping(shopId);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  rows={1}
                  placeholder={`Message ${activeConversation.name}…`}
                  className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border border-gray-200 bg-gray-50/70 px-4 py-3 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!draft.trim() || sendMessage.isPending}
                  aria-label="Send message"
                  className="shrink-0 rounded-full bg-emerald-600 p-3 text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {sendMessage.isPending ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </button>
              </div>
              {sendMessage.isError && (
                <p className="mt-2 text-xs font-semibold text-red-600">
                  Could not send the message. Please try again.
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-300">
              <MessageSquare className="h-7 w-7" />
            </span>
            <p className="mt-4 text-[15px] font-bold text-gray-800">
              {conversationsLoading ? 'Loading conversations…' : 'No conversations selected'}
            </p>
            <p className="mt-1 max-w-xs text-[13px] font-medium text-gray-400">
              Pick a customer from the inbox to read and reply to their messages.
            </p>
          </div>
        )}
      </div>

      {/* Customer panel (wide screens, real thread info only) */}
      {activeConversation && (
        <aside className="hidden w-[280px] shrink-0 border-l border-gray-100 xl:block">
          <SellerChatCustomerSidebar
            name={activeConversation.name}
            avatar={activeConversation.avatar}
            startedAt={messages[0]?.created_at ?? null}
            messageCount={messages.length}
            unreadCount={activeConversation.unread}
            shopId={shopId || null}
          />
        </aside>
      )}

      {/* Share real product modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Share a product"
        >
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 cursor-default"
            onClick={() => setProductModalOpen(false)}
          />
          <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="text-[15px] font-extrabold text-gray-900">Share a product</h3>
                <p className="text-xs font-medium text-gray-400">
                  Sends the product name, price and your store link to the customer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-gray-100 px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Search your products…"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2.5 pl-9 pr-3 text-sm font-medium outline-none transition placeholder:text-gray-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {productsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-gray-300" />
                </div>
              ) : shopProducts.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <Package className="mx-auto h-8 w-8 text-gray-200" />
                  <p className="mt-3 text-sm font-bold text-gray-700">No products found</p>
                  <p className="mt-1 text-[13px] font-medium text-gray-400">
                    {productQuery
                      ? 'Try a different search.'
                      : 'Add products from the Products section first.'}
                  </p>
                </div>
              ) : (
                <ul className="space-y-1">
                  {shopProducts.map((product) => {
                    const image = product.images?.[0];
                    return (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() =>
                            handleSendProduct(product.id, product.name, product.price)
                          }
                          disabled={sendMessage.isPending}
                          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-emerald-50 disabled:opacity-50"
                        >
                          {image ? (
                            <Image
                              src={image}
                              alt=""
                              width={44}
                              height={44}
                              className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-gray-100"
                            />
                          ) : (
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-300 ring-1 ring-gray-100">
                              <Package className="h-5 w-5" />
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-gray-900">
                              {product.name}
                            </span>
                            <span className="block text-[13px] font-semibold text-emerald-700">
                              {inr.format(product.price)}
                            </span>
                          </span>
                          <Send className="h-4 w-4 shrink-0 text-gray-300" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
