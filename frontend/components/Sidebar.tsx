'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter, usePathname } from 'next/navigation';

interface ChatHistoryItem {
    id: number;
    title: string;
    created_at: string;
}

export default function Sidebar({
    isOpen,
    onClose,
    currentChatId,
    onNewChat
}: {
    isOpen: boolean;
    onClose: () => void;
    currentChatId?: number;
    onNewChat: () => void;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const queryClient = useQueryClient();
    const [editingChatId, setEditingChatId] = useState<number | null>(null);
    const [editTitle, setEditTitle] = useState('');

    const { data: history } = useQuery<ChatHistoryItem[]>({
        queryKey: ['chatHistory'],
        queryFn: async () => {
            const res = await api.get('/chat/history');
            return res.data;
        }
    });

    const updateTitleMutation = useMutation({
        mutationFn: async ({ id, title }: { id: number; title: string }) => {
            await api.put(`/chat/history/${id}`, { title });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['chatHistory'] });
            setEditingChatId(null);
        }
    });

    const handleSaveTitle = (id: number) => {
        if (!editTitle.trim()) return;
        updateTitleMutation.mutate({ id, title: editTitle });
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        router.push('/login');
    };

    return (
        <>
            <aside
                className={`fixed inset-y-0 left-0 z-40 w-100 flex-col border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111318] transition-transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 md:flex`}
                id="mobile-sidebar"
            >
                <div className="flex h-full flex-col justify-between p-4">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-10"
                                style={{ backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuCuw16hqrTroN3YP_PdYuW1GYj8uQxJW19iG_vz6l3t6Z38aBisgWgMP5upPTmRGKoNtfJ1dMg1L98HEleUVxyjy09x7khjW_3CrOKjsG7Hu6hYi0wLYnh-cFtyXixeNg349_0vyPkYnOvcW9q-tp30zXNIbxADtXpMIuUuByWP75KWg5drxlTZD3PsCBmby65QQG_74PDu1YiSXb06CWmtCOyQ-PoKQvjOZkhelTGEj5SLR8bYVh0pL4vYirXxqc0NWhw7ciVc2dM")' }}>
                            </div>
                            <div className="flex flex-col">
                                <h1 className="text-gray-900 dark:text-white text-base font-medium leading-normal">Knowledge AI</h1>
                                <p className="text-gray-500 dark:text-[#9da6b9] text-sm font-normal leading-normal">Ask your documents.</p>
                            </div>
                        </div>
                        <button
                            onClick={onNewChat}
                            className="flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-primary text-white text-sm font-bold leading-normal tracking-[0.015em] hover:bg-primary/90 transition-colors"
                        >
                            <span className="truncate">New Chat</span>
                        </button>
                        <div className="flex flex-col gap-1 overflow-y-auto max-h-[calc(100vh-300px)]">
                            <p className="px-3 text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">Chat History</p>
                            {history?.map((chat) => (
                                <div key={chat.id} className="group relative flex items-center">
                                    {editingChatId === chat.id ? (
                                        <div className="flex flex-1 items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800">
                                            <input
                                                type="text"
                                                value={editTitle}
                                                onChange={(e) => setEditTitle(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleSaveTitle(chat.id);
                                                    if (e.key === 'Escape') setEditingChatId(null);
                                                }}
                                                className="flex-1 bg-transparent text-sm font-medium text-gray-900 dark:text-white focus:outline-none min-w-0"
                                                autoFocus
                                            />
                                            <button
                                                onClick={() => handleSaveTitle(chat.id)}
                                                className="text-green-600 hover:text-green-700"
                                            >
                                                <span className="material-symbols-outlined text-lg">check</span>
                                            </button>
                                            <button
                                                onClick={() => setEditingChatId(null)}
                                                className="text-red-500 hover:text-red-600"
                                            >
                                                <span className="material-symbols-outlined text-lg">close</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => router.push(`/chat?id=${chat.id}`)}
                                            className={`flex flex-1 items-center gap-3 px-3 py-2 rounded-lg text-left pr-8 ${currentChatId === chat.id ? 'bg-primary/10 dark:bg-[#282e39]' : 'hover:bg-gray-100 dark:hover:bg-gray-800/50'}`}
                                        >
                                            <span className={`material-symbols-outlined text-xl ${currentChatId === chat.id ? 'text-primary dark:text-white' : 'text-gray-500 dark:text-white'}`}>chat_bubble</span>
                                            <p className={`text-sm font-medium leading-normal truncate ${currentChatId === chat.id ? 'text-primary dark:text-white' : 'text-gray-700 dark:text-white'}`}>
                                                {chat.title.slice(0, 16)} {chat.title.length > 16 && '...'}
                                            </p>
                                        </button>
                                    )}

                                    {editingChatId !== chat.id && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setEditingChatId(chat.id);
                                                setEditTitle(chat.title);
                                            }}
                                            className="absolute right-2 p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 dark:text-gray-400"
                                            title="Rename chat"
                                        >
                                            <span className="material-symbols-outlined text-base">edit</span>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="flex flex-col gap-1">
                        <Link href="/docs" className={`flex items-center gap-3 px-3 py-2 rounded-lg ${pathname?.startsWith('/docs') ? 'bg-primary/10 dark:bg-[#282e39]' : 'hover:bg-gray-100 dark:hover:bg-gray-800/50'}`}>
                            <span className={`material-symbols-outlined text-xl ${pathname?.startsWith('/docs') ? 'text-primary dark:text-white' : 'text-gray-500 dark:text-white'}`}>description</span>
                            <p className={`text-sm font-normal leading-normal ${pathname?.startsWith('/docs') ? 'text-primary dark:text-white' : 'text-gray-700 dark:text-white'}`}>Documents</p>
                        </Link>
                        <Link href="/settings" className={`flex items-center gap-3 px-3 py-2 rounded-lg ${pathname?.startsWith('/settings') ? 'bg-primary/10 dark:bg-[#282e39]' : 'hover:bg-gray-100 dark:hover:bg-gray-800/50'}`}>
                            <span className={`material-symbols-outlined text-xl ${pathname?.startsWith('/settings') ? 'text-primary dark:text-white' : 'text-gray-500 dark:text-white'}`}>settings</span>
                            <p className={`text-sm font-normal leading-normal ${pathname?.startsWith('/settings') ? 'text-primary dark:text-white' : 'text-gray-700 dark:text-white'}`}>Settings</p>
                        </Link>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800/50 w-full text-left"
                        >
                            <span className="material-symbols-outlined text-gray-500 dark:text-white text-xl">logout</span>
                            <p className="text-gray-700 dark:text-white text-sm font-normal leading-normal">Logout</p>
                        </button>
                    </div>
                </div>
            </aside>
            {isOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/50 md:hidden"
                    onClick={onClose}
                ></div>
            )}
        </>
    );
}
