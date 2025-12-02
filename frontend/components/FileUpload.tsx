'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { Upload, File, X } from 'lucide-react';

export default function FileUpload() {
    const [files, setFiles] = useState<File[]>([]);
    const [uploading, setUploading] = useState(false);
    const { showToast } = useToast();
    const queryClient = useQueryClient();

    const onDrop = useCallback((acceptedFiles: File[]) => {
        setFiles(prev => [...prev, ...acceptedFiles]);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf'],
            'text/plain': ['.txt']
        }
    });

    const removeFile = (index: number) => {
        setFiles(files.filter((_, i) => i !== index));
    };

    const uploadMutation = useMutation({
        mutationFn: async (filesToUpload: File[]) => {
            const formData = new FormData();
            filesToUpload.forEach(file => {
                formData.append('files', file);
            });
            const response = await api.post('/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            return response.data;
        },
        onSuccess: (data) => {
            showToast(`Successfully uploaded ${data.document_count} documents with ${data.chunks_added} chunks.`, 'success');
            setFiles([]);
            // Invalidate documents query to refresh the list
            queryClient.invalidateQueries({ queryKey: ['documents'] });
        },
        onError: (error) => {
            console.error(error);
            showToast('Failed to upload files', 'error');
        }
    });

    const handleUpload = () => {
        if (files.length === 0) return;
        setUploading(true);
        uploadMutation.mutate(files, {
            onSettled: () => setUploading(false)
        });
    };

    return (
        <div className="space-y-4">
            <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary'}`}
            >
                <input {...getInputProps()} />
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">
                    Drag & drop files here, or click to select files
                </p>
                <p className="text-xs text-gray-500 mt-1">
                    PDF and TXT files supported
                </p>
            </div>

            {files.length > 0 && (
                <div className="space-y-2">
                    {files.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-800 rounded">
                            <div className="flex items-center space-x-2">
                                <File className="h-4 w-4 text-blue-500" />
                                <span className="text-sm truncate max-w-[200px]">{file.name}</span>
                                <span className="text-xs text-gray-500">({(file.size / 1024).toFixed(1)} KB)</span>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => removeFile(index)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                    <Button
                        className="w-full"
                        onClick={handleUpload}
                        disabled={uploading || uploadMutation.isPending}
                    >
                        {uploading ? 'Uploading...' : 'Upload Files'}
                    </Button>
                </div>
            )}
        </div>
    );
}
