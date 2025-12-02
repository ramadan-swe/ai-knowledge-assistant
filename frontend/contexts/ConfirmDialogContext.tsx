'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

interface ConfirmDialogOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
}

interface ConfirmDialogContextType {
    showConfirm: (options: ConfirmDialogOptions) => void;
}

const ConfirmDialogContext = createContext<ConfirmDialogContextType | undefined>(undefined);

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
    const [dialog, setDialog] = useState<ConfirmDialogOptions | null>(null);

    const showConfirm = (options: ConfirmDialogOptions) => {
        setDialog(options);
    };

    const handleConfirm = () => {
        dialog?.onConfirm();
        setDialog(null);
    };

    const handleCancel = () => {
        setDialog(null);
    };

    return (
        <ConfirmDialogContext.Provider value={{ showConfirm }}>
            {children}

            {/* Confirmation Dialog Modal */}
            {dialog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={handleCancel}
                    ></div>

                    {/* Dialog */}
                    <div className="relative bg-white dark:bg-[#111318] rounded-xl shadow-2xl max-w-md w-full mx-4 p-6 border border-gray-200 dark:border-[#3b4354] animate-in zoom-in-95">
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20 shrink-0">
                                <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-2xl">warning</span>
                            </div>
                            <div className="flex-1">
                                <h3 className="text-gray-900 dark:text-white text-lg font-bold leading-tight mb-2">
                                    {dialog.title}
                                </h3>
                                <p className="text-gray-600 dark:text-gray-400 text-sm leading-normal">
                                    {dialog.message}
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleCancel}
                                className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                                {dialog.cancelText || 'Cancel'}
                            </button>
                            <button
                                onClick={handleConfirm}
                                className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors"
                            >
                                {dialog.confirmText || 'Confirm'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmDialogContext.Provider>
    );
}

export function useConfirmDialog() {
    const context = useContext(ConfirmDialogContext);
    if (!context) {
        throw new Error('useConfirmDialog must be used within ConfirmDialogProvider');
    }
    return context;
}
