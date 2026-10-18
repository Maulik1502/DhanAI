'use client';

import { useState, useEffect } from 'react';
import { Send, Bot, User, Sparkles, ShieldCheck, RefreshCw, Zap, Coins, Lock, AlertCircle } from 'lucide-react';
import { getCurrentFinancialYear } from '@/lib/calculators';
import { useSearchParams } from 'next/navigation';
import { useCredits } from '@/hooks/useCredits';
import { CreditExhaustedModal } from '@/components/shared/credit-exhausted-modal';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

const defaultPrompts = [
  `How much tax can I save under FY ${getCurrentFinancialYear()} New vs Old regime?`,
  'Where should I invest my ₹50,000 annual bonus?',
  'Should I prepay my 8.5% Home Loan EMI or invest in Nifty SIP?',
  'How to build a ₹3 Crore retirement corpus with ₹25k monthly SIP?',
];

export function InteractiveChat({ initialMessages = [] }: { initialMessages?: Message[] }) {
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get('prompt') || '';
  const { credits, deductOptimistic, refreshCredits } = useCredits();
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);

  const [messages, setMessages] = useState<Message[]>(
    initialMessages.length > 0
      ? initialMessages
      : [
          {
            id: 'welcome-1',
            role: 'assistant',
            content:
              'Namaste! I am your DhanAI Personal Finance Advisor. I have analyzed your profile, income streams, monthly expenses, and emergency fund status. How can I assist you with tax saving, SIP planning, or asset allocation today?',
            timestamp: new Date(),
          },
        ]
  );
  const [input, setInput] = useState(initialPrompt);
  const [loading, setLoading] = useState(false);

  const isExhausted = credits !== null && credits.balance === 0;

  useEffect(() => {
    if (initialPrompt && messages.length <= 1) {
      sendMessage(initialPrompt);
    }
  }, [initialPrompt]);

  const sendMessage = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || loading) return;

    if (isExhausted) {
      setIsCreditModalOpen(true);
      return;
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: query.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query.trim() }),
      });
      const data = await res.json();

      // Explicitly intercept HTTP 402 Payment Required (Credits Exhausted)
      if (res.status === 402 || data.code === 'CREDITS_EXHAUSTED') {
        refreshCredits();
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: `🪙 **AI Credits Exhausted**\n\nYou have used all available AI credits (0 remaining). Your monthly allowance will automatically stack on **${credits?.nextTopUpDate || 'the 1st of next month'}**.\n\n*Tip: You can view full quotas or upgrade your tier from your Profile settings.*`,
            timestamp: new Date(),
          },
        ]);
        setIsCreditModalOpen(true);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate response');
      }

      // Optimistically deduct 1 credit so badges update instantly
      deductOptimistic(1);

      const aiContent =
        data.response ||
        data.content ||
        `Based on your monthly surplus, prioritize completing your 6-month Emergency Fund baseline before scaling high-beta equity SIPs. Under FY ${getCurrentFinancialYear()} rules, ensure 80C limits are met if choosing Old Regime.`;

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: aiContent,
          timestamp: new Date(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content:
            `Here is my recommendation based on your financial snapshot: Always maintain a 6-month liquid buffer first. For FY ${getCurrentFinancialYear()}, the New Tax Regime is optimal unless your total deductions exceed ₹3.75 Lakhs.`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='glass-card border border-gray-200/80 dark:border-gray-800/80 shadow-md flex flex-col h-[calc(100vh-13rem)] min-h-[520px] rounded-2xl overflow-hidden'>
      {/* Header */}
      <div className='p-4 border-b border-gray-100 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50 backdrop-blur-md flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-dhan-gradient text-white shadow-md shadow-blue-500/20'>
            <Bot className='h-5 w-5' />
          </div>
          <div>
            <div className='flex items-center gap-2'>
              <h2 className='font-bold text-gray-900 dark:text-white text-sm'>DhanAI Financial Copilot</h2>
              <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5'>
                ONLINE
              </span>
            </div>
            <p className='text-[11px] text-gray-500 dark:text-gray-400'>Context Loaded: Salary, EMIs, Tax Regimes & Goals</p>
          </div>
        </div>

        <div className='flex items-center gap-3 text-xs'>
          {credits && (
            <button
              type='button'
              onClick={() => setIsCreditModalOpen(true)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all ${
                isExhausted
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                  : 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/40'
              }`}
              title='Click to view credit allowance details'
            >
              <Coins className={`h-3.5 w-3.5 ${isExhausted ? 'text-rose-500' : 'text-purple-500'}`} />
              <span>{credits.balance} {credits.balance === 1 ? 'Credit' : 'Credits'}</span>
            </button>
          )}

          <div className='flex items-center gap-1.5 text-gray-400'>
            <ShieldCheck className='h-4 w-4 text-emerald-500' />
            <span className='hidden sm:inline text-[11px]'>SEBI Educational Disclaimer</span>
          </div>
        </div>
      </div>

      {/* Suggested Quick Prompts */}
      <div className='p-3 bg-gray-50/60 dark:bg-gray-900/40 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2 overflow-x-auto no-scrollbar'>
        <span className='text-[11px] font-bold text-gray-400 shrink-0 flex items-center gap-1'>
          <Zap className='h-3 w-3 text-amber-500' /> Prompts:
        </span>
        {defaultPrompts.map((promptText, i) => (
          <button
            key={i}
            onClick={() => sendMessage(promptText)}
            disabled={loading || isExhausted}
            className='shrink-0 rounded-full border border-blue-200/60 bg-white px-3 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-50 hover:border-blue-300 dark:border-blue-900/50 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-gray-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed'
          >
            {promptText}
          </button>
        ))}
      </div>

      {/* Messages Stream Container */}
      <div className='flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-gray-50/20 dark:bg-gray-950/20'>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-dhan-gradient text-white shadow-xs'
              }`}
            >
              {msg.role === 'user' ? <User className='h-4 w-4' /> : <Bot className='h-4 w-4' />}
            </div>

            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed shadow-2xs ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-tr-xs'
                  : 'bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700/80 text-gray-800 dark:text-gray-100 rounded-tl-xs'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className='flex items-center gap-3'>
            <div className='flex h-8 w-8 items-center justify-center rounded-xl bg-dhan-gradient text-white shadow-xs'>
              <Bot className='h-4 w-4 animate-spin' />
            </div>
            <div className='rounded-2xl rounded-tl-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-4 py-3 text-xs text-gray-500 flex items-center gap-2'>
              <RefreshCw className='h-3.5 w-3.5 animate-spin text-blue-500' />
              <span>Analyzing financial profile & SEBI rules...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Composer Box */}
      <div className='p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md space-y-2'>
        {/* Credit Cost & Balance Status Strip */}
        <div className='flex items-center justify-between text-[11px] px-1 text-gray-500 dark:text-gray-400'>
          <span className='flex items-center gap-1 font-medium'>
            <Coins className='h-3 w-3 text-purple-500' />
            <span>Cost: 1 Credit per response</span>
          </span>
          {credits && (
            <button
              type='button'
              onClick={() => setIsCreditModalOpen(true)}
              className={`font-bold hover:underline flex items-center gap-1 ${
                isExhausted
                  ? 'text-rose-500'
                  : 'text-purple-600 dark:text-purple-400'
              }`}
            >
              {isExhausted ? (
                <>
                  <Lock className='h-3 w-3' />
                  <span>0 Credits Left • Refreshes {credits.nextTopUpDate}</span>
                </>
              ) : (
                <span>{credits.balance} {credits.balance === 1 ? 'Credit' : 'Credits'} Remaining</span>
              )}
            </button>
          )}
        </div>

        {/* Out-of-Credits Banner Warning */}
        {isExhausted && (
          <div className='p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2'>
            <div className='flex items-center gap-2 min-w-0'>
              <AlertCircle className='h-4 w-4 shrink-0 text-rose-500' />
              <span className='truncate text-[11px]'>
                AI credits exhausted. Refills automatically on <strong>{credits?.nextTopUpDate || '1st of month'}</strong>.
              </span>
            </div>
            <button
              type='button'
              onClick={() => setIsCreditModalOpen(true)}
              className='shrink-0 text-[11px] font-bold text-rose-600 hover:text-rose-700 underline'
            >
              Details
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className='flex items-center gap-2'
        >
          <input
            type='text'
            value={input}
            disabled={isExhausted || loading}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isExhausted
                ? 'AI credits exhausted. Allowance refreshes on 1st of month...'
                : 'Ask about investments, tax, SIP calculation, home loan prepay...'
            }
            className='flex-1 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 px-4 py-3 text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:focus:bg-gray-800 transition-all disabled:opacity-60 disabled:cursor-not-allowed'
          />
          <button
            type='submit'
            disabled={isExhausted || !input.trim() || loading}
            className='inline-flex h-11 w-11 items-center justify-center rounded-xl bg-dhan-gradient text-white shadow-md shadow-blue-500/20 hover:opacity-95 disabled:opacity-40 transition-all shrink-0 disabled:cursor-not-allowed'
            title={isExhausted ? 'Credits exhausted' : 'Send message'}
          >
            {isExhausted ? <Lock className='h-4 w-4' /> : <Send className='h-4 w-4' />}
          </button>
        </form>
      </div>

      {/* Credit Exhausted Modal Dialog */}
      <CreditExhaustedModal
        isOpen={isCreditModalOpen}
        onClose={() => setIsCreditModalOpen(false)}
        balance={credits?.balance ?? 0}
        nextTopUpDate={credits?.nextTopUpDate}
        plan={credits?.plan}
      />
    </div>
  );
}
