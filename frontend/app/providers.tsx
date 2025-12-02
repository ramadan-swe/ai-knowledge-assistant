'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { ToastProvider } from '@/contexts/ToastContext';
import { ConfirmDialogProvider } from '@/contexts/ConfirmDialogContext';

export default function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(() => new QueryClient());

    return (
        <QueryClientProvider client={queryClient}>
            <ToastProvider>
                <ConfirmDialogProvider>
                    {children}
                </ConfirmDialogProvider>
            </ToastProvider>
        </QueryClientProvider>
    );
}
