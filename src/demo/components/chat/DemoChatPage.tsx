'use client';

import React, { useState, useRef, useEffect } from 'react';
import { demoAIResponses, DemoAIChatMessage } from '@/demo/data/ai-responses';
import { demoUser } from '@/demo/data/user';
import { Bot, Send, RefreshCw, Loader2 } from 'lucide-react';

export function DemoChatPage() {
  const [messages, setMessages] = useState<DemoAIChatMessage[]>(
    demoAIResponses.initialChatHistory
  );
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [responseIndex, setResponseIndex] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = (textToSend?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query) return;

    // 1. Add user message
    const userMsg: DemoAIChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // 2. Select appropriate response from pre-built array (keyword match or cyclic)
    const lowerQuery = query.toLowerCase();
    let matchedResponse = demoAIResponses.rotatingChatResponses.find((r) =>
      r.keywords.some((kw) => lowerQuery.includes(kw))
    );

    if (!matchedResponse) {
      matchedResponse =
        demoAIResponses.rotatingChatResponses[
          responseIndex % demoAIResponses.rotatingChatResponses.length
        ];
      setResponseIndex((prev) => prev + 1);
    }

    // 3. Simulate thinking delay (1.2s)
    setTimeout(() => {
      const botMsg: DemoAIChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: matchedResponse!.response,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestions: matchedResponse!.suggestions,
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 1200);
  };

  const handleResetChat = () => {
    setMessages(demoAIResponses.initialChatHistory);
    setResponseIndex(0);
  };

  return (
    <div className='flex flex-col h-[calc(100vh-10rem)] max-w-4xl mx-auto rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 shadow-xl overflow-hidden backdrop-blur-xl'>
      {/* Top Header */}
      <div className='p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-gray-50/80 dark:bg-gray-950/80'>
        <div className='flex items-center gap-3'>
          <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-purple-600 text-white shadow-md'>
            <Bot className='h-5 w-5' />
          </div>
          <div>
            <div className='flex items-center gap-2'>
              <h3 className='text-sm font-bold text-gray-900 dark:text-white'>
                DhanAI Copilot Financial Advisor
              </h3>
              <span className='rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-1.5 py-0.2 border border-blue-200 dark:border-blue-800/60'>
                Demo Mode
              </span>
            </div>
            <p className='text-[10px] text-gray-500 dark:text-gray-400'>
              Instant Static Responses • Pre-built reasoning for Alexander Wright
            </p>
          </div>
        </div>

        <button
          onClick={handleResetChat}
          className='flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 text-xs transition-colors'
          title='Reset Chat'
        >
          <RefreshCw className='h-3.5 w-3.5' />
          <span className='hidden sm:inline'>Reset</span>
        </button>
      </div>

      {/* Message History Scroll Area */}
      <div className='flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs bg-gray-50/30 dark:bg-gray-950/20'>
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[88%] ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              {/* Avatar */}
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl shrink-0 font-bold ${
                  isUser
                    ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white'
                    : 'bg-blue-600 text-white shadow-md'
                }`}
              >
                {isUser ? demoUser.name.charAt(0) : <Bot className='h-4 w-4' />}
              </div>

              {/* Message Bubble */}
              <div className='space-y-2'>
                <div
                  className={`p-4 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-blue-600 text-white rounded-tr-none font-medium'
                      : 'bg-white dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700/80 text-gray-900 dark:text-gray-100 rounded-tl-none shadow-xs'
                  }`}
                >
                  {msg.text}
                </div>

                <div
                  className={`flex items-center gap-2 text-[10px] text-gray-400 dark:text-gray-500 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <span className='text-[9px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 border border-blue-200/50 dark:border-blue-900/50 px-1.5 py-0.2 rounded'>
                      Demo Intelligence
                    </span>
                  )}
                </div>

                {/* Optional follow-up suggestion chips */}
                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className='flex flex-wrap gap-1.5 pt-1'>
                    {msg.suggestions.map((sug, i) => (
                      <button
                        key={i}
                        onClick={() => handleSendMessage(sug)}
                        className='px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200/80 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 text-[11px] font-semibold transition-all text-left shadow-2xs'
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {isTyping && (
          <div className='flex gap-3 max-w-[80%] mr-auto items-center text-xs text-gray-500 dark:text-gray-400'>
            <div className='flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md'>
              <Bot className='h-4 w-4' />
            </div>
            <div className='p-3.5 rounded-2xl bg-white dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700/80 flex items-center gap-2 shadow-xs'>
              <Loader2 className='h-3.5 w-3.5 animate-spin text-blue-500 dark:text-blue-400' />
              <span>DhanAI is analyzing portfolio rules...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className='p-3 sm:p-4 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950/90'>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className='flex items-center gap-2'
        >
          <input
            type='text'
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder='Ask about your taxes, retirement, portfolio rebalancing, or goals...'
            className='flex-1 h-11 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 px-4 text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
          />
          <button
            type='submit'
            disabled={!inputText.trim() || isTyping}
            className='h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs'
          >
            <Send className='h-4 w-4' />
            <span className='hidden sm:inline text-xs'>Send</span>
          </button>
        </form>
        <p className='text-[10px] text-center text-gray-400 dark:text-gray-500 mt-2'>
          Simulated AI Demo: Responses cycle through comprehensive pre-built financial analyses.
        </p>
      </div>
    </div>
  );
}
