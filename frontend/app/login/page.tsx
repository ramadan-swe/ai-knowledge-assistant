'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export default function LoginPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const router = useRouter();
    const { showToast } = useToast();

    const mutation = useMutation({
        mutationFn: async () => {
            const endpoint = isLogin ? '/login' : '/signup';
            const payload = isLogin
                ? new URLSearchParams({ username: email, password })
                : { email, password };

            const response = await authApi.post(endpoint, payload, {
                headers: isLogin ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}
            });
            return response.data;
        },
        onSuccess: (data) => {
            if (isLogin) {
                localStorage.setItem('token', data.access_token);
                router.push('/chat');
            } else {
                setIsLogin(true);
                showToast('Account created! Please login.', 'success');
            }
        },
        onError: (error: any) => {
            showToast(error.response?.data?.detail || 'An error occurred', 'error');
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        mutation.mutate();
    };

    return (
        <div className="relative flex min-h-screen w-full flex-col">
            <div className="grid flex-1 grid-cols-1 md:grid-cols-2">
                {/* Left Column: Branding */}
                <div className="hidden md:flex flex-col justify-center items-center bg-gray-100 dark:bg-black/20 p-8 lg:p-12 relative overflow-hidden">
                    <div className="w-full max-w-md space-y-6 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
                                <span className="material-symbols-outlined text-white" style={{ fontSize: '32px', fontVariationSettings: "'FILL' 1" }}>psychology</span>
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">KnowledgeAI</p>
                        </div>
                        <div className="space-y-3">
                            <h1 className="text-gray-900 dark:text-white tracking-tight text-4xl font-bold leading-tight">Unlock Your Knowledge</h1>
                            <p className="text-gray-600 dark:text-gray-400 text-lg font-normal leading-normal">Your intelligent assistant for instant insights.</p>
                        </div>
                    </div>
                    <div className="absolute inset-0 z-0">
                        <div className="w-full h-full bg-center bg-no-repeat bg-cover opacity-5 dark:opacity-10"
                            style={{ backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuDgb4dlgIdQ1_3Zlqs0J9IihpAY_HIsndlFhnulE40FMn0w0TEETS77882BP6INnG73zJZJWqG6j-YkOInniysIc0bo0dbpp0dSSzYr9_EZksX6bjYD-FyR5deN6reiV9vh_WsRvuJhPOecomIJL7SelOE7R0AXphsBIcAQRbFBYnP383Tj_BEHliXamsMl7vQr0Rm5KWM3lG7EKtqFqS5Pv-8iE3qD4c1jRxbgY2K8OaQ4IFryAWAtDxmX6bqku_Ud-dCm3Vr2rrQ")' }}>
                        </div>
                    </div>
                </div>
                {/* Right Column: Authentication Form */}
                <div className="flex flex-col items-center justify-center p-6 sm:p-8 md:p-12">
                    <div className="w-full max-w-md space-y-8">
                        {/* Page Heading */}
                        <div className="text-left">
                            <p className="text-gray-900 dark:text-white text-3xl font-bold leading-tight tracking-[-0.033em]">
                                {isLogin ? 'Log in to your account' : 'Create an account'}
                            </p>
                            <p className="text-gray-500 dark:text-gray-400 text-base font-normal leading-normal mt-2">
                                {isLogin ? 'Welcome back! Please enter your details.' : 'Get started with your free account.'}
                            </p>
                        </div>
                        {/* Social Logins */}
                        <div className="flex w-full flex-col sm:flex-row gap-3">
                            <button className="flex-1 flex min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-base font-bold leading-normal tracking-[0.015em] border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                <img alt="Google icon" className="w-5 h-5 mr-3" src="https://lh3.googleusercontent.com/aida-public/AB6AXuATsJSusySEI_y-j7Ei7ykqmy6KePvkDKw2Byw340DkLKRxP0Z71vkIBv8JBO4C5nWTi-ymtzEkTmcGwnYHZNNbUCdj21ZOV8AnwUGrea7lF34NvJc3ekt-dCLO05dnA8qQ5L_ZYsvd-eGp1v1lmpm9UuP3c0Ry7uC7d9bx0tYXlMAi4x4Mv7btIIWLYQohbj66gkwIaHHGbRv3Mb-6ntGv5pzOWwbVWmY5jTBglCTTn9QdymSrekrnEcK9f1g4vuhn_94j3A2_fZg" />
                                <span className="truncate">Continue with Google</span>
                            </button>
                            <button className="flex-1 flex min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-base font-bold leading-normal tracking-[0.015em] border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                <img alt="GitHub icon" className="w-5 h-5 mr-3 filter dark:invert" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB_J9laUM8ZarQROqKLcdfjrKQhdU3LS084n-3bZnlhhsmd1MHyZPod8xoaUO2zhuePFdyPs-U_9p8ARmtTZKQon-5rTOPSd1XwDF3PWm_OB1yW90MwLbOBjcuW-zhaHgdFWzCG0gsI8nVifeh-WLxLAuupgMqIxGeLiaVuZzJJb9O0fjBOU5iGIIv-kPMVdypxbLAd4_uG3C6FWp7eRuH-P2sPf_Olt9RsAYaiZgmkpxliChIhSG-5g5j9jvtPzcYccaKC9dovCe4" />
                                <span className="truncate">Continue with GitHub</span>
                            </button>
                        </div>
                        {/* Divider */}
                        <div className="flex items-center gap-4">
                            <hr className="flex-1 border-gray-200 dark:border-gray-700" />
                            <span className="text-gray-500 dark:text-gray-400 text-sm">OR</span>
                            <hr className="flex-1 border-gray-200 dark:border-gray-700" />
                        </div>
                        {/* Email/Password Form */}
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="email">Email</label>
                                <input
                                    className="block w-full h-12 px-4 rounded-lg border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary focus:border-primary transition-shadow"
                                    id="email"
                                    placeholder="you@example.com"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="password">Password</label>
                                <div className="relative">
                                    <input
                                        className="block w-full h-12 px-4 rounded-lg border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary focus:border-primary transition-shadow pr-10"
                                        id="password"
                                        placeholder="••••••••"
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <button
                                        className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                                        type="button"
                                    >
                                        <span className="material-symbols-outlined text-xl">visibility_off</span>
                                    </button>
                                </div>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                    <input
                                        className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-primary focus:ring-primary"
                                        id="remember-me"
                                        name="remember-me"
                                        type="checkbox"
                                    />
                                    <label className="ml-2 block text-sm text-gray-700 dark:text-gray-300" htmlFor="remember-me">Remember me</label>
                                </div>
                                <div className="text-sm">
                                    <a className="font-medium text-primary hover:text-primary/80" href="#">Forgot password?</a>
                                </div>
                            </div>
                            <button
                                className="flex w-full min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-5 bg-primary text-white text-base font-bold leading-normal tracking-[0.015em] hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/50 dark:focus:ring-offset-background-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                type="submit"
                                disabled={mutation.isPending}
                            >
                                <span className="truncate">{mutation.isPending ? 'Loading...' : (isLogin ? 'Login' : 'Sign Up')}</span>
                            </button>
                        </form>
                        {/* Switch to Sign Up */}
                        <p className="text-center text-sm text-gray-500 dark:text-gray-400">
                            {isLogin ? "Don't have an account? " : "Already have an account? "}
                            <button onClick={() => setIsLogin(!isLogin)} className="font-semibold leading-6 text-primary hover:text-primary/80">
                                {isLogin ? 'Sign Up' : 'Login'}
                            </button>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
