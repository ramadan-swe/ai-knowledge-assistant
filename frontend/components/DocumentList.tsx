'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useConfirmDialog } from '@/contexts/ConfirmDialogContext';
import { Button } from '@/components/ui/button';
import { FileText, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

interface Document {
    id: number;
    filename: string;
    type: string;
    size: number;
    created_at: string;
}

export default function DocumentList() {
    const queryClient = useQueryClient();
    const { showConfirm } = useConfirmDialog();

    const { data: documents, isLoading } = useQuery({
        queryKey: ['documents'],
        queryFn: async () => {
            const response = await api.get<Document[]>('/docs');
            return response.data;
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => {
            await api.delete(`/docs/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['documents'] });
        }
    });

    if (isLoading) return <div>Loading documents...</div>;

    return (
        <div className="space-y-4">
            {documents?.length === 0 ? (
                <div className="text-center text-gray-500 py-8">No documents uploaded yet.</div>
            ) : (
                <div className="grid gap-4">
                    {documents?.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
                            <div className="flex items-center space-x-4">
                                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded">
                                    <FileText className="h-6 w-6 text-blue-500" />
                                </div>
                                <div>
                                    <h3 className="font-medium">{doc.filename}</h3>
                                    <p className="text-sm text-gray-500">
                                        {(doc.size / 1024).toFixed(1)} KB • {format(new Date(doc.created_at), 'MMM d, yyyy')}
                                    </p>
                                </div>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={() => {
                                    showConfirm({
                                        title: 'Delete Document',
                                        message: `Are you sure you want to delete "${doc.filename}"? This action cannot be undone.`,
                                        confirmText: 'Delete',
                                        cancelText: 'Cancel',
                                        onConfirm: () => deleteMutation.mutate(doc.id)
                                    });
                                }}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
