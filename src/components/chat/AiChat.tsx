'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle, Send, X, Mail, RotateCcw } from 'lucide-react';
import { SUGGESTED_QUESTIONS, type KnowledgeLink } from '@/lib/chat/knowledge';

interface ChatUiMessage {
  role: 'user' | 'assistant';
  content: string;
  links?: KnowledgeLink[];
  isError?: boolean;
  errorCode?: string;
}

const GREETING: ChatUiMessage = {
  role: 'assistant',
  content:
    'Hi! I\'m the Bazaario assistant. Ask me about shopping from local stores, delivery charges, online payments, rentals, or selling your own shop on Bazaario.',
};

// Routes where the assistant should not appear (payment/auth/admin surfaces).
const HIDDEN_FIRST_SEGMENTS = new Set([
  'admin',
  'seller',
  'checkout',
  'login',
  'signup',
  'set-password',
  'order-success',
]);

const MAX_INPUT_CHARS = 1000;
const REQUEST_TIMEOUT_MS = 25_000;

export default function AiChat() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatUiMessage[]>([GREETING]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isConfigured, setIsConfigured] = useState(true);

  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const firstSegment = (pathname ?? '').split('/').filter(Boolean)[0] ?? '';
  const isHiddenRoute = HIDDEN_FIRST_SEGMENTS.has(firstSegment);
  const showSuggestions = messages.length === 1 && messages[0]?.role === 'assistant';

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages, isSending, scrollToBottom]);

  const closeChat = useCallback(() => {
    setIsOpen(false);
    abortRef.current?.abort();
    launcherRef.current?.focus();
  }, []);

  const openChat = useCallback(() => {
    setIsOpen(true);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const sendHistory = useCallback(
    async (history: ChatUiMessage[]) => {
      setIsSending(true);
      const controller = new AbortController();
      abortRef.current = controller;
      const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history.map((m) => ({ role: m.role, content: m.content })),
          }),
          signal: controller.signal,
        });
        const payload = (await response.json().catch(() => ({}))) as {
          reply?: string;
          links?: KnowledgeLink[];
          error?: { code?: string; message?: string };
        };

        if (!response.ok) {
          const code = payload.error?.code ?? 'CHAT_UNAVAILABLE';
          if (code === 'CHAT_NOT_CONFIGURED') setIsConfigured(false);
          const friendly =
            code === 'CHAT_NOT_CONFIGURED'
              ? 'The Bazaario assistant is not available right now. You can reach our support team at connect@bazaario.online.'
              : code === 'RATE_LIMITED'
                ? 'You\'re sending messages too quickly. Please wait a little and try again.'
                : 'Sorry, I couldn\'t answer that right now. Please try again.';
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', content: friendly, isError: true, errorCode: code },
          ]);
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: payload.reply ?? 'I don\'t have an answer for that yet — try the FAQ or contact support.',
            links: payload.links,
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: 'Sorry, something went wrong sending your message. Please try again.',
            isError: true,
            errorCode: 'NETWORK_ERROR',
          },
        ]);
      } finally {
        window.clearTimeout(timer);
        abortRef.current = null;
        setIsSending(false);
      }
    },
    []
  );

  const handleSendText = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isSending) return;
      const userMessage: ChatUiMessage = { role: 'user', content: trimmed };
      const history = [...messages, userMessage];
      setMessages(history);
      setInput('');
      void sendHistory(history);
    },
    [messages, isSending, sendHistory]
  );

  const handleRetry = useCallback(() => {
    if (isSending) return;
    setMessages((prev) => {
      const cleaned = [...prev];
      if (cleaned[cleaned.length - 1]?.isError) cleaned.pop();
      void sendHistory(cleaned);
      return cleaned;
    });
  }, [isSending, sendHistory]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    handleSendText(input);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendText(input);
    }
    if (event.key === 'Escape') {
      closeChat();
    }
  };

  if (isHiddenRoute) return null;

  const lastMessage = messages[messages.length - 1];
  const canRetry = !isSending && Boolean(lastMessage?.isError) && isConfigured;

  return (
    <>
      {/* Launcher */}
      {!isOpen && (
        <button
          ref={launcherRef}
          type="button"
          onClick={openChat}
          aria-label="Open Bazaario assistant"
          aria-expanded={false}
          className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-[45] flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#064e3b] text-white shadow-xl shadow-emerald-950/25 transition hover:bg-[#065a45] focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 lg:right-6 lg:bottom-6"
        >
          <MessageCircle className="h-6 w-6 stroke-[2.2]" />
        </button>
      )}

      {/* Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Bazaario assistant chat"
          className="animate-in fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-[55] flex max-h-[min(620px,calc(100dvh-7rem))] flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl shadow-emerald-950/20 fade-in zoom-in-95 sm:inset-x-auto sm:right-4 sm:w-[380px] lg:right-6 lg:bottom-24"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 bg-[#064e3b] px-5 py-4 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <MessageCircle className="h-5 w-5" />
              </span>
              <div className="min-w-0 leading-tight">
                <h2 className="truncate text-sm font-extrabold">Bazaario Assistant</h2>
                <p className="truncate text-[11px] text-emerald-100/80">
                  Answers from bazaario.online
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeChat}
              aria-label="Close assistant"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-emerald-100 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-label="Conversation"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className="max-w-[85%]">
                  <div
                    className={
                      message.role === 'user'
                        ? 'rounded-2xl rounded-br-md bg-[#064e3b] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-white break-words'
                        : message.isError
                          ? 'rounded-2xl rounded-bl-md bg-rose-50 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-rose-800 break-words'
                          : 'rounded-2xl rounded-bl-md bg-emerald-50 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-gray-800 break-words'
                    }
                  >
                    {message.content}
                    {message.isError && message.errorCode === 'CHAT_NOT_CONFIGURED' && (
                      <a
                        href="mailto:connect@bazaario.online"
                        className="mt-2 inline-flex items-center gap-1.5 font-bold text-emerald-800 underline underline-offset-2"
                      >
                        <Mail className="h-3.5 w-3.5" /> Email support
                      </a>
                    )}
                  </div>

                  {message.links && message.links.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {message.links.map((link) => (
                        <a
                          key={link.href}
                          href={link.href}
                          className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-50"
                        >
                          {link.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start" aria-label="Assistant is typing">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-emerald-50 px-4 py-3">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 motion-safe:animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 motion-safe:animate-bounce [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 motion-safe:animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}

            {canRetry && (
              <div className="flex justify-start">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry
                </button>
              </div>
            )}

            {showSuggestions && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGGESTED_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => handleSendText(question)}
                    disabled={isSending}
                    className="cursor-pointer rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Composer */}
          <form onSubmit={onSubmit} className="border-t border-gray-100 px-4 pt-3 pb-2">
            <div className="flex items-end gap-2">
              <label htmlFor="bazaario-assistant-input" className="sr-only">
                Ask the Bazaario assistant
              </label>
              <textarea
                id="bazaario-assistant-input"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT_CHARS))}
                onKeyDown={onKeyDown}
                rows={1}
                maxLength={MAX_INPUT_CHARS}
                disabled={!isConfigured}
                placeholder={
                  isConfigured
                    ? 'Ask about delivery, payments, orders…'
                    : 'Assistant unavailable right now'
                }
                className="max-h-28 flex-1 resize-none rounded-2xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100 focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending || !isConfigured}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-[#064e3b] text-white transition hover:bg-[#065a45] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </div>
            <p className="pt-2 text-center text-[10px] leading-snug text-gray-400">
              Answers use public Bazaario pages and may be incomplete. Please
              don&apos;t share passwords, OTPs or payment details here.
            </p>
          </form>
        </section>
      )}
    </>
  );
}
