'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Sidebar from '@/components/Sidebar';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const router = useRouter();

    // Fetch stats
    const { data: chatHistory } = useQuery({
        queryKey: ['chatHistory'],
        queryFn: async () => {
            const res = await api.get('/chat/history');
            return res.data;
        }
    });

    const { data: documents } = useQuery({
        queryKey: ['documents'],
        queryFn: async () => {
            const res = await api.get('/documents');
            return res.data;
        }
    });

    const totalChats = chatHistory?.length || 0;
    const totalDocuments = documents?.length || 0;

    const handleNewChat = () => {
        router.push('/chat');
        setIsSidebarOpen(false);
    };

    return (
        <div className="flex h-screen w-full bg-background-light dark:bg-background-dark font-display">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                onNewChat={handleNewChat}
            />

            <main className="flex flex-1 flex-col overflow-y-auto">
                {/* Mobile Header */}
                <div className="flex items-center px-4 py-3 border-b border-gray-200 dark:border-gray-800 md:hidden bg-background-light dark:bg-background-dark sticky top-0 z-20">
                    <button
                        onClick={() => setIsSidebarOpen(true)}
                        className="p-2 -ml-2 rounded-md text-gray-800 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800/50"
                    >
                        <span className="material-symbols-outlined text-2xl">menu</span>
                    </button>
                    <h2 className="ml-4 text-base font-medium leading-normal text-gray-900 dark:text-white">Dashboard</h2>
                </div>

                <div className="flex-1 p-6 lg:p-8">
                    <div className="max-w-7xl mx-auto">
                        {/* Page Header */}
                        <div className="mb-8">
                            <h1 className="text-gray-900 dark:text-white text-3xl font-bold leading-tight tracking-[-0.033em] mb-2">Dashboard Overview</h1>
                            <p className="text-gray-500 dark:text-[#9da6b9] text-base font-normal leading-normal">Monitor your knowledge base activity and performance.</p>
                        </div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                            <div className="flex flex-col gap-3 rounded-xl border border-gray-200 dark:border-[#3b4354] bg-white dark:bg-[#111318] p-6">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 dark:bg-[#282e39]">
                                        <span className="material-symbols-outlined text-primary dark:text-white text-2xl">description</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <p className="text-gray-500 dark:text-[#9da6b9] text-sm font-normal leading-normal">Total Documents</p>
                                        <p className="text-gray-900 dark:text-white text-2xl font-bold leading-tight tracking-[-0.033em]">{totalDocuments}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 rounded-xl border border-gray-200 dark:border-[#3b4354] bg-white dark:bg-[#111318] p-6">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 dark:bg-[#282e39]">
                                        <span className="material-symbols-outlined text-primary dark:text-white text-2xl">chat_bubble</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <p className="text-gray-500 dark:text-[#9da6b9] text-sm font-normal leading-normal">Total Chats</p>
                                        <p className="text-gray-900 dark:text-white text-2xl font-bold leading-tight tracking-[-0.033em]">{totalChats}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 rounded-xl border border-gray-200 dark:border-[#3b4354] bg-white dark:bg-[#111318] p-6">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 dark:bg-[#282e39]">
                                        <span className="material-symbols-outlined text-primary dark:text-white text-2xl">speed</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <p className="text-gray-500 dark:text-[#9da6b9] text-sm font-normal leading-normal">Avg. Response Time</p>
                                        <p className="text-gray-900 dark:text-white text-2xl font-bold leading-tight tracking-[-0.033em]">1.2s</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Recent Activity */}
                        <div className="rounded-xl border border-gray-200 dark:border-[#3b4354] bg-white dark:bg-[#111318] p-6">
                            <h2 className="text-gray-900 dark:text-white text-xl font-bold leading-tight tracking-[-0.015em] mb-4">Recent Activity</h2>
                            <div className="flex flex-col gap-3">
                                {chatHistory?.slice(0, 5).map((chat: any) => (
                                    <div key={chat.id} className="flex items-center gap-4 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 dark:bg-[#282e39]">
                                            <span className="material-symbols-outlined text-primary dark:text-white">chat</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-gray-900 dark:text-white text-sm font-medium leading-normal truncate">{chat.title}</p>
                                            <p className="text-gray-500 dark:text-[#9da6b9] text-xs font-normal leading-normal">
                                                {new Date(chat.created_at).toLocaleDateString()} at {new Date(chat.created_at).toLocaleTimeString()}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => router.push(`/chat?id=${chat.id}`)}
                                            className="text-primary hover:text-primary/80 text-sm font-medium"
                                        >
                                            View
                                        </button>
                                    </div>
                                ))}
                                {(!chatHistory || chatHistory.length === 0) && (
                                    <p className="text-gray-500 dark:text-[#9da6b9] text-sm text-center py-8">No recent activity</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
