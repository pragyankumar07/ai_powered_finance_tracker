import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    PaperAirplaneIcon,
    SparklesIcon,
    TrashIcon,
} from '@heroicons/react/24/outline';
import { useChatWithAI } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../utils';
import Avatar from '../ui/Avatar';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    suggestions?: string[];
}

const AIChatbot: React.FC = () => {
    const { user } = useAuth();
    const [messages, setMessages] = useState<Message[]>([
        {
            id: 'welcome',
            role: 'assistant',
            content: `Hi ${user?.firstName || 'there'}! I'm your AI financial assistant. How can I help you manage your money today?`,
            timestamp: new Date(),
            suggestions: [
                'How much did I spend this month?',
                'What are my top spending categories?',
                'Am I on track with my savings?',
                'How can I save more money?'
            ]
        }
    ]);
    const [input, setInput] = useState('');
    const [includeFinancialData, setIncludeFinancialData] = useState(true);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatMutation = useChatWithAI();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (e?: React.FormEvent, customText?: string) => {
        if (e) e.preventDefault();
        const textToSend = customText || input;
        if (!textToSend.trim() || chatMutation.isPending) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: textToSend.trim(),
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');

        try {
            const response = await chatMutation.mutateAsync({
                question: textToSend.trim(),
                includeFinancialData,
            });

            const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: response?.data?.response || response?.fallback?.response || "I'm sorry, I couldn't process that request.",
                timestamp: new Date(),
                suggestions: response?.data?.followUpSuggestions || response?.fallback?.followUpSuggestions || [],
            };

            setMessages(prev => [...prev, assistantMessage]);
        } catch (error) {
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: "I'm sorry, I'm having trouble connecting to my brain right now. Please try again later.",
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMessage]);
        }
    };

    const clearChat = () => {
        if (window.confirm('Are you sure you want to clear the conversation?')) {
            setMessages([{
                id: 'welcome',
                role: 'assistant',
                content: `Hi ${user?.firstName || 'there'}! I'm your AI financial assistant. How can I help you manage your money today?`,
                timestamp: new Date(),
                suggestions: [
                    'How much did I spend this month?',
                    'What are my top spending categories?',
                    'Am I on track with my savings?'
                ]
            }]);
        }
    };

    return (
        <div className="flex flex-col h-[600px] glass-card rounded-2xl overflow-hidden shadow-premium border border-white/20">
            {/* Chat Header */}
            <div className="px-6 py-4 border-b border-gray-100/50 flex items-center justify-between bg-white/40 backdrop-blur-md">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                        <SparklesIcon className="h-6 w-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-900">AI Assistant</h3>
                        <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">Online & Analysis Ready</span>
                        </div>
                    </div>
                </div>
                <button
                    onClick={clearChat}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Clear Conversation"
                >
                    <TrashIcon className="h-5 w-5" />
                </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-gray-200">
                <AnimatePresence initial={false}>
                    {messages.map((message) => (
                        <motion.div
                            key={message.id}
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.3 }}
                            className={cn(
                                'flex w-full gap-3',
                                message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                            )}
                        >
                            <div className="flex-shrink-0 mt-1">
                                {message.role === 'assistant' ? (
                                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
                                        <SparklesIcon className="h-4 w-4" />
                                    </div>
                                ) : (
                                    <Avatar
                                        src={user?.profilePhoto?.url}
                                        firstName={user?.firstName}
                                        lastName={user?.lastName}
                                        className="h-8 w-8"
                                    />
                                )}
                            </div>
                            <div className={cn(
                                'max-w-[80%] flex flex-col',
                                message.role === 'user' ? 'items-end' : 'items-start'
                            )}>
                                <div className={cn(
                                    'px-4 py-3 rounded-2xl text-sm shadow-sm',
                                    message.role === 'user'
                                        ? 'bg-primary-600 text-white rounded-tr-none'
                                        : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none'
                                )}>
                                    {message.content}
                                </div>

                                {message.role === 'assistant' && message.suggestions && message.suggestions.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {message.suggestions.map((suggestion, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => handleSend(undefined, suggestion)}
                                                className="text-[11px] px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100 hover:bg-indigo-100 transition-colors duration-200"
                                            >
                                                {suggestion}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                <span className="text-[10px] text-gray-400 mt-1 px-1">
                                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {chatMutation.isPending && (
                    <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex gap-3"
                    >
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                            <SparklesIcon className="h-4 w-4 text-indigo-400 animate-pulse" />
                        </div>
                        <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-tl-none shadow-sm">
                            <div className="flex gap-1">
                                <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
                                <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.15s]" />
                                <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" />
                            </div>
                        </div>
                    </motion.div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white/60 backdrop-blur-md border-t border-gray-100/50">
                <form onSubmit={handleSend} className="relative">
                    <textarea
                        rows={1}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        placeholder="Ask anything about your finances..."
                        className="w-full pl-4 pr-12 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all resize-none shadow-inner"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || chatMutation.isPending}
                        className={cn(
                            "absolute right-2 top-2 p-2 rounded-lg transition-all duration-200",
                            input.trim() && !chatMutation.isPending
                                ? "bg-primary-600 text-white shadow-lg shadow-primary-200"
                                : "bg-gray-100 text-gray-400 cursor-not-allowed"
                        )}
                    >
                        <PaperAirplaneIcon className="h-5 w-5" />
                    </button>
                </form>
                <div className="mt-2 flex items-center justify-between px-1">
                    <label className="flex items-center gap-2 cursor-pointer group">
                        <div className="relative">
                            <input
                                type="checkbox"
                                className="sr-only"
                                checked={includeFinancialData}
                                onChange={(e) => setIncludeFinancialData(e.target.checked)}
                            />
                            <div className={cn(
                                "block w-8 h-4 rounded-full transition-colors",
                                includeFinancialData ? "bg-primary-600" : "bg-gray-300"
                            )} />
                            <div className={cn(
                                "absolute left-1 top-1 bg-white w-2 h-2 rounded-full transition-transform transform",
                                includeFinancialData ? "translate-x-4" : ""
                            )} />
                        </div>
                        <span className="text-[10px] font-medium text-gray-500 uppercase tracking-tighter group-hover:text-gray-700 transition-colors">
                            Include Personal Context
                        </span>
                    </label>
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                        <SparklesIcon className="h-3 w-3" /> Powered by GPT-4
                    </span>
                </div>
            </div>
        </div>
    );
};

export default AIChatbot;
