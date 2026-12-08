import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bot,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { sendChatPrompt, type ChatMessage } from '../../services/chatService';
import { fetchAiHealthStatus } from '../../services/geminiService';
import type { PhotoSession, PhotographerProfile } from '../../types/photography';

interface AIChatbotWidgetProps {
  profile: PhotographerProfile;
  latestSession: PhotoSession | null;
}

const QUICK_PROBLEMS = [
  'My photos look blurry',
  'Too dark at night',
  "Camera won't open",
  'How to brighten live camera',
  'Best Pro Mode settings',
  'Why is my score low?',
];

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, lineIdx) => {
        if (!line.trim()) return null;
        // Split inline **bold** and `code` tokens cleanly
        const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        return (
          <p key={lineIdx} className="leading-relaxed">
            {tokens.map((tok, idx) => {
              if (tok.startsWith('**') && tok.endsWith('**')) {
                return (
                  <strong key={idx} className="font-semibold text-white">
                    {tok.slice(2, -2)}
                  </strong>
                );
              }
              if (tok.startsWith('`') && tok.endsWith('`')) {
                return (
                  <code
                    key={idx}
                    className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#FFB36B]"
                  >
                    {tok.slice(1, -1)}
                  </code>
                );
              }
              return <span key={idx}>{tok}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

function createWelcomeMessage(profile: PhotographerProfile): ChatMessage {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    text: `Hi! I'm **AAKSHA AI**, your photography coach & app troubleshooter. Ask me about **camera issues, blurry/dark shots, Pro & Night Mode, angles, poses, color grading, or OTP sign-in** for your **${profile.preferredGenre}** shoots.`,
    source: 'assistant',
    timestamp: new Date().toISOString(),
  };
}

export function AIChatbotWidget({ profile, latestSession }: AIChatbotWidgetProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(profile),
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void fetchAiHealthStatus().then((status) => {
      setAiConfigured(status.aiConfigured);
    });
  }, []);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
        inputRef.current?.focus();
      }, 60);
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleSend = async (promptText?: string) => {
    const trimmed = (promptText ?? input).trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!promptText) setInput('');
    setIsSending(true);

    try {
      const reply = await sendChatPrompt(nextHistory, {
        route: location.pathname,
        profile,
        latestSession,
      });

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: reply.text,
        source: reply.source,
        suggestedAction: reply.suggestedAction,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleReset = () => {
    setMessages([createWelcomeMessage(profile)]);
  };

  return (
    <>
      {/* Floating Chat Toggle Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 12 }}
            onClick={() => setIsOpen(true)}
            aria-label="Open AAKSHA AI Help Chatbot"
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] p-[2px] shadow-neonPink transition hover:scale-105 active:scale-95"
          >
            <span className="flex items-center gap-2 rounded-full bg-[#09090F] px-4 py-2.5 text-xs font-semibold text-white">
              <MessageSquareText className="h-4 w-4 text-[#FF72A8]" />
              <span>Ask AI Help</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Expandable Chat Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-4 right-4 z-50 flex h-[540px] max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-3xl glass-panel border-gradient-glow shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#09090F]/85 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF72A8]/30 via-[#A855F7]/30 to-[#FFB36B]/25 ring-1 ring-white/15">
                  <Bot className="h-4 w-4 text-[#FF72A8]" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-display text-sm font-bold text-white">
                    <span>AAKSHA AI Assistant</span>
                    <Sparkles className="h-3 w-3 text-[#FFB36B]" />
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-white/60">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        aiConfigured ? 'bg-emerald-400' : 'bg-[#FFB36B]'
                      }`}
                    />
                    <span>
                      {aiConfigured
                        ? 'Gemini AI Connected'
                        : 'Smart Photography & Troubleshooter'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset conversation"
                  className="rounded-full p-1.5 text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close AI chatbot"
                  className="rounded-full p-1.5 text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages Thread */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-[#09090F]/60 px-4 py-3.5"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs ${
                        isUser
                          ? 'bg-gradient-to-r from-[#FF72A8]/30 via-[#A855F7]/30 to-[#FFB36B]/20 text-white ring-1 ring-[#FF72A8]/40'
                          : 'bg-white/[0.05] text-white/85 ring-1 ring-white/[0.08]'
                      }`}
                    >
                      {renderFormattedText(msg.text)}

                      {msg.suggestedAction && (
                        <button
                          type="button"
                          onClick={() => {
                            navigate(msg.suggestedAction!.to);
                            setIsOpen(false);
                          }}
                          className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#FFB36B] transition hover:bg-white/20"
                        >
                          <span>{msg.suggestedAction.label}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {isSending && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-white/[0.05] px-3.5 py-2 text-xs text-white/70 ring-1 ring-white/[0.08]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF72A8]" />
                    <span>Thinking...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Problem Chips */}
            <div className="border-t border-white/[0.06] bg-[#09090F]/80 px-3 py-2">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {QUICK_PROBLEMS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isSending}
                    onClick={() => void handleSend(q)}
                    className="shrink-0 rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium text-white/75 ring-1 ring-white/10 transition hover:border-[#FF72A8]/50 hover:text-white disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-center gap-2 border-t border-white/[0.08] bg-[#09090F]/95 px-3 py-2.5"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Describe any photo or app problem..."
                aria-label="Ask AAKSHA AI Assistant"
                className="flex-1 rounded-full border border-white/10 bg-[#15131C] px-4 py-2 text-xs text-white placeholder:text-white/40 outline-none transition focus:border-[#FF72A8]/60"
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label="Send message"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] text-[#09090F] shadow-neonPink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
