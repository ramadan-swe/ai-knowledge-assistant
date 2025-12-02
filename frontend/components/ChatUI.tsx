'use client';

import { useState, useRef, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Send, Bot, User, ChevronDown, ChevronRight } from 'lucide-react';

interface Source {
    text: string;
    metadata: {
        source: string;
        chunk_index: number;
        [key: string]: any;
    };
}

interface Message {
    role: 'user' | 'assistant';
    content: string;
    sources?: Source[];
}

export default function ChatUI() {
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Load history
    const { data: history } = useQuery({
        queryKey: ['chatHistory'],
        queryFn: async () => {
            const response = await api.get('/chat/history');
            return response.data;
        }
    });

    // Initialize messages from history
    useEffect(() => {
        if (history) {
            const formattedHistory: Message[] = history.flatMap((item: any) => [
                { role: 'user', content: item.question },
                { role: 'assistant', content: item.answer, sources: item.sources }
            ]);
            setMessages(formattedHistory);
        }
    }, [history]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const mutation = useMutation({
        mutationFn: async (question: string) => {
            const response = await api.post('/ask', { question });
            return response.data;
        },
        onSuccess: (data) => {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: data.answer,
                sources: data.sources
            }]);
        },
        onError: () => {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "Sorry, I encountered an error processing your request."
            }]);
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        const question = input;
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: question }]);
        mutation.mutate(question);
    };

    return (
        <div className="flex flex-col h-[calc(100vh-10rem)]">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, index) => (
                    <div
                        key={index}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] rounded-lg p-4 ${msg.role === 'user'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted'
                                }`}
                        >
                            <div className="flex items-start gap-2">
                                {msg.role === 'assistant' ? <Bot className="h-5 w-5 mt-1" /> : <User className="h-5 w-5 mt-1" />}
                                <div className="flex-1">
                                    <p className="whitespace-pre-wrap">{msg.content}</p>

                                    {msg.sources && msg.sources.length > 0 && (
                                        <div className="mt-4 pt-4 border-t border-primary-foreground/20">
                                            <p className="text-xs font-semibold mb-2">Sources:</p>
                                            <div className="space-y-2">
                                                {msg.sources.map((source, idx) => (
                                                    <SourceItem key={idx} source={source} />
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
                {mutation.isPending && (
                    <div className="flex justify-start">
                        <div className="bg-muted rounded-lg p-4">
                            <div className="flex items-center gap-2">
                                <Bot className="h-5 w-5" />
                                <span className="animate-pulse">Thinking...</span>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t bg-background">
                <form onSubmit={handleSubmit} className="flex gap-2">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask a question about your documents..."
                        disabled={mutation.isPending}
                        className="flex-1"
                    />
                    <Button type="submit" disabled={mutation.isPending || !input.trim()}>
                        <Send className="h-4 w-4" />
                    </Button>
                </form>
            </div>
        </div>
    );
}

function SourceItem({ source }: { source: Source }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <div className="text-xs bg-black/5 dark:bg-white/5 rounded p-2">
            <button
                onClick={() => setExpanded(!expanded)}
                className="flex items-center w-full text-left font-medium hover:underline"
            >
                {expanded ? <ChevronDown className="h-3 w-3 mr-1" /> : <ChevronRight className="h-3 w-3 mr-1" />}
                {source.metadata.source} (Chunk {source.metadata.chunk_index})
            </button>
            {expanded && (
                <p className="mt-1 pl-4 text-muted-foreground border-l-2 border-primary/20">
                    {source.text}
                </p>
            )}
        </div>
    );
}
