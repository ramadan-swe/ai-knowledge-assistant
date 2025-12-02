'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import Sidebar from '@/components/Sidebar';

interface Source {
    text: string;
    metadata: {
        source: string;
        chunk_index: number;
        [key: string]: any;
    };
}

interface Prompt {
    id: number;
    question: string;
    answer: string | null;
    sources?: Source[] | null;
    status: string;
    error?: string | null;
    created_at: string;
}

interface ChatHistory {
    id: number;
    title: string;
    prompts: Prompt[];
}

function ChatContent() {
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Prompt[]>([]);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [pendingPromptId, setPendingPromptId] = useState<number | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const searchParams = useSearchParams();
    const router = useRouter();
    const queryClient = useQueryClient();

    const chatId = searchParams.get('id') ? parseInt(searchParams.get('id')!) : undefined;

    // Load chat history list (for sidebar) - handled in Sidebar component, but we need to invalidate it on new chat

    // Load specific chat details if chatId exists
    // Since we don't have a specific endpoint for single chat details yet, 
    // we'll fetch the full history and filter. 
    // TODO: Optimize this with a backend endpoint GET /chat/history/{id}
    const { data: allHistory } = useQuery<ChatHistory[]>({
        queryKey: ['chatHistory'],
        queryFn: async () => {
            const res = await api.get('/chat/history');
            return res.data;
        },
        refetchInterval: pendingPromptId ? 2000 : false, // Poll every 2s if there's a pending message
    });

    useEffect(() => {
        if (chatId && allHistory) {
            const chat = allHistory.find(h => h.id === chatId);
            if (chat) {
                setMessages(chat.prompts);

                // Check if pending prompt is now completed
                if (pendingPromptId) {
                    const pendingPrompt = chat.prompts.find(p => p.id === pendingPromptId);
                    if (pendingPrompt && pendingPrompt.status === 'completed') {
                        setPendingPromptId(null);
                    }
                }
            }
        } else if (!chatId) {
            setMessages([]);
        }
    }, [chatId, allHistory, pendingPromptId]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };



    const mutation = useMutation({
        mutationFn: async (question: string) => {
            const response = await api.post('/ask', {
                question,
                chat_history_id: chatId
            });
            return response.data;
        },
        onSuccess: (data) => {
            // Set pending prompt ID to start polling
            setPendingPromptId(data.prompt_id);

            // If this was a new chat, redirect to the new chat ID
            if (!chatId && data.chat_history_id) {
                router.push(`/chat?id=${data.chat_history_id}`);
            }

            // Invalidate chat history to show the new pending message
            queryClient.invalidateQueries({ queryKey: ['chatHistory'] });
        },
        onError: () => {
            // Handle error
        }
    });

    useEffect(() => {
        scrollToBottom();
    }, [messages, mutation.isPending]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        const question = input;

        // Optimistic update for UI
        if (chatId) {
            // If we have a chat ID, we can optimistically show the user message
            // If not, we wait for redirect
        }

        // For now, let's just clear input and mutate. 
        // We'll handle the UI update in onSuccess or via optimistic updates if we want to be fancy.
        // But to match the "You" bubble immediately:
        if (chatId) {
            // We can't easily add a "pending" prompt to the strict Prompt type without changing it.
            // Let's rely on the mutation loading state.
        }

        mutation.mutate(question);
        setInput('');
    };

    const handleNewChat = () => {
        router.push('/chat');
        setMessages([]);
        setIsSidebarOpen(false);
    };

    return (
        <div className="flex h-screen w-full bg-background-light dark:bg-background-dark font-display text-gray-800 dark:text-white">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                currentChatId={chatId}
                onNewChat={handleNewChat}
            />

            <main className="flex flex-1 flex-col h-full relative">
                {/* Mobile Header */}
                <div className="flex items-center px-4 py-3 border-b border-gray-200 dark:border-gray-800 md:hidden bg-background-light dark:bg-background-dark sticky top-0 z-20">
                    <button
                        onClick={() => setIsSidebarOpen(true)}
                        className="p-2 -ml-2 rounded-md text-gray-800 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800/50"
                    >
                        <span className="material-symbols-outlined text-2xl">menu</span>
                    </button>
                    <h2 className="ml-4 text-base font-medium leading-normal text-gray-900 dark:text-white">Knowledge AI</h2>
                </div>

                <div className="flex-1 overflow-y-auto">
                    <div className="flex-1 p-4 md:p-6 lg:p-8">
                        <div className="mx-auto max-w-full md:max-w-3xl">
                            <div className="flex flex-col gap-6">
                                {messages.map((msg, idx) => (
                                    <div key={msg.id || idx} className="flex flex-col gap-6">
                                        {/* User Message */}
                                        <div className="flex items-start gap-3 justify-end">
                                            <div className="flex flex-1 flex-col gap-1 items-end">
                                                <p className="text-gray-500 dark:text-[#9da6b9] text-[13px] font-normal leading-normal max-w-full sm:max-w-lg text-right">You</p>
                                                <p className="text-base font-normal leading-normal flex max-w-full sm:max-w-lg rounded-lg px-4 py-3 bg-primary text-white">
                                                    {msg.question}
                                                </p>
                                            </div>
                                        </div>

                                        {/* AI Response */}
                                        <div className="flex items-start gap-3">
                                            <div className="flex flex-1 flex-col gap-2 items-start">
                                                <p className="text-gray-500 dark:text-[#9da6b9] text-[13px] font-normal leading-normal max-w-full sm:max-w-lg">AI Assistant</p>
                                                <div className="flex flex-col gap-3 w-full max-w-full sm:max-w-lg">
                                                    {msg.status === 'pending' || msg.status === 'processing' ? (
                                                        <div className="text-base font-normal leading-normal rounded-lg px-4 py-3 bg-gray-100 dark:bg-[#282e39] text-gray-500 dark:text-gray-400">
                                                            <div className="flex items-center gap-2">
                                                                <span className="animate-pulse">●</span>
                                                                <span>{msg.status === 'pending' ? 'Thinking...' : 'Processing...'}</span>
                                                            </div>
                                                        </div>
                                                    ) : msg.status === 'failed' ? (
                                                        <div className="text-base font-normal leading-normal rounded-lg px-4 py-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
                                                            <div className="flex items-center gap-2">
                                                                <span className="material-symbols-outlined text-xl">error</span>
                                                                <span>Failed to generate response</span>
                                                            </div>
                                                            {msg.error && (
                                                                <p className="text-sm mt-2 opacity-75">{msg.error}</p>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <div className="text-base font-normal leading-normal rounded-lg px-4 py-3 bg-gray-100 dark:bg-[#282e39] text-gray-900 dark:text-white whitespace-pre-wrap">
                                                                {msg.answer}
                                                            </div>
                                                            {msg.sources && msg.sources.length > 0 && (
                                                                <details className="flex flex-col rounded-lg border border-gray-200 dark:border-[#3b4354] bg-transparent dark:bg-[#111318] px-[15px] py-[7px] group w-full">
                                                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-2">
                                                                        <p className="text-gray-900 dark:text-white text-sm font-medium leading-normal">Sources</p>
                                                                        <span className="material-symbols-outlined text-gray-500 dark:text-white group-open:rotate-180 transition-transform">expand_more</span>
                                                                    </summary>
                                                                    <div className="flex flex-col gap-2 pb-2">
                                                                        {msg.sources.map((source, sIdx) => (
                                                                            <p key={sIdx} className="text-gray-500 dark:text-[#9da6b9] text-sm font-normal leading-normal">
                                                                                Source {sIdx + 1}: {source.metadata.source}, Page {source.metadata.page || 'N/A'}
                                                                            </p>
                                                                        ))}
                                                                    </div>
                                                                </details>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {/* Pending State */}
                                {mutation.isPending && (
                                    <div className="flex flex-col gap-6">
                                        <div className="flex items-start gap-3 justify-end">
                                            <div className="flex flex-1 flex-col gap-1 items-end">
                                                <p className="text-gray-500 dark:text-[#9da6b9] text-[13px] font-normal leading-normal max-w-full sm:max-w-lg text-right">You</p>
                                                <p className="text-base font-normal leading-normal flex max-w-full sm:max-w-lg rounded-lg px-4 py-3 bg-primary text-white">
                                                    {mutation.variables}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <div className="flex flex-1 flex-col gap-2 items-start">
                                                <p className="text-gray-500 dark:text-[#9da6b9] text-[13px] font-normal leading-normal max-w-full sm:max-w-lg">AI Assistant</p>
                                                <div className="flex items-center gap-2 text-gray-500">
                                                    <span className="animate-pulse">Thinking...</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="sticky bottom-0 bg-background-light dark:bg-background-dark p-4 md:p-6 lg:p-8">
                    <div className="mx-auto max-w-full md:max-w-3xl">
                        <div className="relative">
                            <textarea
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSubmit(e);
                                    }
                                }}
                                className="w-full resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#282e39] p-3 pr-12 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50"
                                placeholder="Ask a question about your documents..."
                                rows={1}
                                disabled={mutation.isPending}
                            ></textarea>
                            <button
                                onClick={handleSubmit}
                                disabled={mutation.isPending || !input.trim()}
                                className="absolute bottom-2 right-2.5 flex h-8 w-8 items-center justify-center rounded-md bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <span className="material-symbols-outlined text-xl">arrow_upward</span>
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default function ChatPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <ChatContent />
        </Suspense>
    );
}
