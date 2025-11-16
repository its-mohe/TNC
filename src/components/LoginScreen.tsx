import React, { useState } from 'react';
import { User } from '../types';
import ChevronLeftIcon from './icons/ChevronLeftIcon';

interface LoginScreenProps {
    onStartVerification: (name: string, email: string) => void;
    onBackToHome: () => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onStartVerification, onBackToHome }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');

    const handleSignIn = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !email.trim()) {
            setError('Please enter both your name and email.');
            return;
        }
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            setError('Please enter a valid email address.');
            return;
        }
        
        setError('');
        onStartVerification(name, email);
    }


    return (
        <div className="min-h-screen font-sans text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-4 relative">
             <div className="absolute top-0 left-0 p-4 sm:p-6">
                <button
                    onClick={onBackToHome}
                    className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 transition-colors"
                >
                    <ChevronLeftIcon className="w-5 h-5" />
                    Back to Home
                </button>
            </div>
            <main className="max-w-md w-full">
                <div className="text-center">
                    <img
                        className="mx-auto h-20 w-auto"
                        src="https://wxjqgufljgcfbojdaebj.supabase.co/storage/v1/object/public/downloads/Ministry%20logo.png"
                        alt="Ministry of Higher Education, Labour and Skills Development Logo"
                    />
                    <h1 className="mt-6 text-3xl sm:text-4xl font-bold text-slate-800 dark:text-white tracking-tight">
                        Sign In or Create Account
                    </h1>
                    <p className="mt-4 text-base text-slate-600 dark:text-slate-400">
                        Enter your name and work email to receive a secure sign-in code.
                    </p>
                </div>

                <div className="mt-10 bg-white dark:bg-slate-800/50 p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
                    <form onSubmit={handleSignIn} className="space-y-6">
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Full Name</label>
                            <input
                                type="text"
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="mt-1 block w-full rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2.5 text-base border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                                placeholder="e.g. Jane Doe"
                            />
                        </div>
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Work Email</label>
                            <input
                                type="email"
                                id="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="mt-1 block w-full rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2.5 text-base border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                                placeholder="e.g. jane.doe@bml.com.mv"
                            />
                        </div>
                        {error && <p className="text-sm text-red-600 dark:text-red-400" aria-live="assertive">{error}</p>}
                        <button
                            type="submit"
                            className="w-full inline-flex items-center justify-center rounded-lg border border-transparent bg-indigo-600 px-5 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                        >
                            Send Verification Code
                        </button>
                    </form>
                </div>
                 <div className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    <p>Use an email with a domain like @bml.com.mv, @dhiraagu.com.mv, or @finance.gov.mv to register a pre-listed company.</p>
                </div>

            </main>
             <footer className="absolute bottom-0 text-center py-6 text-sm text-slate-500 dark:text-slate-400 w-full">
                <p>&copy; {new Date().getFullYear()} Ministry of Higher Education, Labour and Skills Development. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default LoginScreen;