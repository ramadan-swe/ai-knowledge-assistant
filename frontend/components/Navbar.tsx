'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from './ui/button';
import { LogOut, MessageSquare, FileText, Upload } from 'lucide-react';

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();

    const handleLogout = () => {
        localStorage.removeItem('token');
        router.push('/login');
    };

    if (pathname === '/login') return null;

    return (
        <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-14 items-center">
                <div className="mr-4 pl-4 hidden md:flex">
                    <Link href="/chat" className="mr-6 flex items-center space-x-2">
                        <span className="hidden font-bold sm:inline-block">
                            AI Assistant
                        </span>
                    </Link>
                    <nav className="flex items-center space-x-6 text-sm font-medium">
                        <Link
                            href="/chat"
                            className={pathname === '/chat' ? 'text-foreground' : 'text-foreground/60'}
                        >
                            Chat
                        </Link>
                        <Link
                            href="/upload"
                            className={pathname === '/upload' ? 'text-foreground' : 'text-foreground/60'}
                        >
                            Upload
                        </Link>
                        <Link
                            href="/docs"
                            className={pathname === '/docs' ? 'text-foreground' : 'text-foreground/60'}
                        >
                            Documents
                        </Link>
                    </nav>
                </div>
                <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
                    <Button variant="ghost" size="sm" onClick={handleLogout}>
                        <span>Logout</span>
                        <LogOut className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </nav>
    );
}
