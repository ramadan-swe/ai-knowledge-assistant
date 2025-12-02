'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import DocumentList from '@/components/DocumentList';
import FileUpload from '@/components/FileUpload';
import Sidebar from '@/components/Sidebar';

export default function DocsPage() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [showUpload, setShowUpload] = useState(false);
    const router = useRouter();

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
                    <h2 className="ml-4 text-base font-medium leading-normal text-gray-900 dark:text-white">Documents</h2>
                </div>

                <div className="flex-1 p-6 lg:p-8">
                    <div className="max-w-7xl mx-auto">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
                            <div>
                                <h1 className="text-gray-900 dark:text-white text-3xl font-bold leading-tight tracking-[-0.033em] mb-2">Documents</h1>
                                <p className="text-gray-500 dark:text-[#9da6b9] text-base font-normal leading-normal">Manage your knowledge base documents.</p>
                            </div>
                            <button
                                onClick={() => setShowUpload(!showUpload)}
                                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                            >
                                <span className="material-symbols-outlined text-xl">{showUpload ? 'close' : 'add'}</span>
                                <span className="font-medium">{showUpload ? 'Cancel' : 'Upload New'}</span>
                            </button>
                        </div>

                        {/* Upload Section */}
                        {showUpload && (
                            <div className="mb-8 rounded-xl border border-gray-200 dark:border-[#3b4354] bg-white dark:bg-[#111318] p-6">
                                <h2 className="text-gray-900 dark:text-white text-xl font-bold leading-tight tracking-[-0.015em] mb-4">Upload Documents</h2>
                                <FileUpload />
                            </div>
                        )}

                        {/* Documents List */}
                        <DocumentList />
                    </div>
                </div>
            </main>
        </div>
    );
}
