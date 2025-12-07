
import React from 'react';
import { getSubmissionStatus } from '../constants';
import DocumentTextIcon from './icons/DocumentTextIcon';
import Squares2x2Icon from './icons/Squares2x2Icon';
import AdjustmentsHorizontalIcon from './icons/AdjustmentsHorizontalIcon';
import UserPlusIcon from './icons/UserPlusIcon';
import ClipboardDocumentListIcon from './icons/ClipboardDocumentListIcon';
import ChartBarIcon from './icons/ChartBarIcon';
import CalendarIcon from './icons/CalendarIcon';
import CheckCircleIcon from './icons/CheckCircleIcon';
import ChevronRightIcon from './icons/ChevronRightIcon';
import { TNRCycle } from '../types';

interface LandingPageProps {
    onGetStarted: () => void;
    activeCycle: TNRCycle | null;
}

const features = [
  {
    name: 'Streamlined Submission',
    description: 'A guided, multi-step form makes submitting detailed requirements easy and efficient.',
    icon: DocumentTextIcon,
    color: 'bg-blue-500',
    iconBg: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  },
  {
    name: 'Centralized Dashboard',
    description: "Manage your organization's profile and track all past submissions in one secure place.",
    icon: Squares2x2Icon,
    color: 'bg-indigo-500',
    iconBg: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400',
  },
  {
    name: 'Customizable Fields',
    description: 'Detail specific training needs, from MNQF levels to target groups and preferred years.',
    icon: AdjustmentsHorizontalIcon,
    color: 'bg-purple-500',
    iconBg: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  },
   {
    name: 'Secure Registration',
    description: 'Verify your organization with your official work email for secure and authorized access.',
    icon: UserPlusIcon,
    color: 'bg-pink-500',
    iconBg: 'bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400',
  },
  {
    name: 'Consolidated History',
    description: 'Easily review, search, and access all your historical submissions at any time.',
    icon: ClipboardDocumentListIcon,
    color: 'bg-orange-500',
    iconBg: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
  },
  {
    name: 'Data-Driven Insights',
    description: 'Contribute to a national database that informs policy and funding for skills development.',
    icon: ChartBarIcon,
    color: 'bg-teal-500',
    iconBg: 'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400',
  },
];

const StatusCard: React.FC<{ onGetStarted: () => void; activeCycle: TNRCycle | null }> = ({ onGetStarted, activeCycle }) => {
    const status = getSubmissionStatus(activeCycle);

    const getStatusColors = () => {
        switch (status.variant) {
            case 'success': return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30';
            case 'warning': return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30';
            case 'danger': return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30';
            default: return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
        }
    };

    const handleClick = () => {
        if (status.isOpen) {
            onGetStarted();
        }
    };

    return (
        <div className="relative mx-auto max-w-4xl -mt-24 px-4 sm:px-6 lg:px-8 z-20">
            <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-xl ring-1 ring-slate-200 dark:ring-slate-700 overflow-hidden">
                <div className="flex flex-col md:flex-row items-stretch">
                    
                    {/* Status Indicator Strip */}
                    <div className={`w-full md:w-3 ${status.variant === 'success' ? 'bg-emerald-500' : status.variant === 'warning' ? 'bg-amber-500' : 'bg-rose-500'}`}></div>

                    {/* Content Area */}
                    <div className="flex-1 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="text-center md:text-left flex-1">
                            <div className="flex flex-col md:flex-row md:items-center gap-3 justify-center md:justify-start mb-2">
                                <span className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 text-sm font-bold border ${getStatusColors()}`}>
                                    <CalendarIcon className="mr-1.5 h-4 w-4" />
                                    {status.shortMessage}
                                </span>
                                {status.cycleName && (
                                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                        Cycle: <span className="font-semibold text-slate-900 dark:text-white">{status.cycleName}</span>
                                    </span>
                                )}
                            </div>
                            <h3 className="text-lg font-medium text-slate-900 dark:text-white">
                                {status.message}
                            </h3>
                            {status.isOpen && status.daysRemaining !== null && (
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Deadline: <span className="font-semibold text-slate-700 dark:text-slate-300">{status.deadline}</span>
                                </p>
                            )}
                        </div>

                        {/* Action Button */}
                         <button
                            onClick={handleClick}
                            disabled={!status.isOpen}
                            className={`
                                group relative inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
                                ${status.isOpen 
                                    ? 'bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-500/25 hover:-translate-y-0.5 focus-visible:outline-indigo-600' 
                                    : 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed opacity-75'}
                            `}
                        >
                            {status.isOpen ? 'Submit Requirements' : 'Submission Closed'}
                            {status.isOpen && <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const StepCard: React.FC<{ number: string; title: string; description: string; icon: React.ElementType }> = ({ number, title, description, icon: Icon }) => (
    <div className="relative flex flex-col items-center p-6 text-center group">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 mb-6 shadow-md ring-1 ring-slate-200 dark:ring-slate-700 group-hover:scale-110 transition-transform duration-300">
            <Icon className="h-10 w-10" />
            <div className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm border-2 border-white dark:border-slate-800">
                {number}
            </div>
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-xs">{description}</p>
    </div>
);

const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, activeCycle }) => {
    const status = getSubmissionStatus(activeCycle);

    const handleGetStarted = () => {
        if (status.isOpen) {
            onGetStarted();
        }
    };

    return (
        <div className="bg-slate-50 dark:bg-slate-900 font-sans text-slate-800 dark:text-slate-200 overflow-x-hidden">
            <main>
                {/* Hero Section */}
                <div className="relative isolate pt-24 pb-32 sm:pb-40 overflow-hidden bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-100 via-slate-50 to-white dark:from-slate-800 dark:via-slate-900 dark:to-slate-950">
                    <div className="px-6 py-16 sm:py-24 lg:px-8 relative z-10">
                        <div className="mx-auto max-w-3xl text-center">
                            <div className="mb-8 flex flex-col items-center justify-center animate-fade-in-up">
                                <img
                                    className="h-24 w-auto mb-6"
                                    src="https://wxjqgufljgcfbojdaebj.supabase.co/storage/v1/object/public/downloads/Ministry%20logo.png"
                                    alt="Ministry of Higher Education, Labour and Skills Development Logo"
                                />
                                <p className="text-lg sm:text-xl font-medium text-slate-700 dark:text-slate-300">
                                    Ministry of Higher Education, Labour and Skills Development
                                </p>
                            </div>
                            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl mb-6 bg-clip-text text-transparent bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-800 dark:from-white dark:via-indigo-200 dark:to-slate-200">
                                National Training Needs Collection System
                            </h1>
                            <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                                Shape the future of the Maldivian workforce. Submit your organization's training requirements to help us identify skill gaps and allocate resources effectively.
                            </p>
                            <div className="mt-10 flex items-center justify-center gap-x-6">
                                <button
                                    onClick={handleGetStarted}
                                    disabled={!status.isOpen}
                                    className={`
                                        rounded-lg px-8 py-4 text-base font-semibold text-white shadow-lg transition-all duration-200 transform
                                        ${status.isOpen 
                                            ? 'bg-indigo-600 hover:bg-indigo-500 hover:scale-105 hover:shadow-indigo-500/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600' 
                                            : 'bg-slate-400 dark:bg-slate-600 cursor-not-allowed opacity-80'}
                                    `}
                                >
                                    {status.isOpen ? 'Get Started' : 'Submissions Closed'}
                                </button>
                                <a href="#features" className="text-sm font-semibold leading-6 text-slate-900 dark:text-white flex items-center gap-1 hover:gap-2 transition-all">
                                    Learn more <span aria-hidden="true">→</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Status Card Overlay */}
                <StatusCard onGetStarted={handleGetStarted} activeCycle={activeCycle} />

                {/* How it Works Section */}
                <div className="mx-auto max-w-7xl px-6 pt-32 pb-20 lg:px-8">
                    <div className="mx-auto max-w-2xl text-center mb-20">
                        <h2 className="text-base font-semibold leading-7 text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">Process</h2>
                        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">How It Works</p>
                        <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">A simplified workflow designed to capture your needs accurately.</p>
                    </div>
                    <div className="relative">
                        {/* Connecting Line (Desktop) */}
                        <div className="hidden md:block absolute top-10 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-slate-200 via-indigo-300 to-slate-200 dark:from-slate-700 dark:via-indigo-900 dark:to-slate-700 -z-10"></div>
                        
                        <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
                            <StepCard 
                                number="1" 
                                title="Register & Verify" 
                                description="Securely sign in using your official organization email." 
                                icon={UserPlusIcon} 
                            />
                            <StepCard 
                                number="2" 
                                title="Define Needs" 
                                description="Input specific skill gaps, qualification levels, and trainee counts." 
                                icon={DocumentTextIcon} 
                            />
                            <StepCard 
                                number="3" 
                                title="Submit & Track" 
                                description="Review your data and track the status via your dashboard." 
                                icon={CheckCircleIcon} 
                            />
                        </div>
                    </div>
                </div>

                {/* Features Section */}
                <div id="features" className="bg-white dark:bg-slate-800 py-24 sm:py-32 border-y border-slate-200 dark:border-slate-700">
                    <div className="mx-auto max-w-7xl px-6 lg:px-8">
                        <div className="mx-auto max-w-2xl lg:mx-0">
                            <h2 className="text-base font-semibold leading-7 text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">Features</h2>
                            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                                Comprehensive Platform
                            </p>
                            <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-400">
                                Everything you need to manage training requirements effectively, designed for ease of use and data accuracy.
                            </p>
                        </div>
                        <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
                            <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-8 lg:max-w-none lg:grid-cols-3">
                                {features.map((feature) => (
                                    <div key={feature.name} className="flex flex-col bg-slate-50 dark:bg-slate-800/50 p-8 rounded-2xl shadow-sm ring-1 ring-slate-200 dark:ring-slate-700 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:bg-white dark:hover:bg-slate-800">
                                        <div className={`flex h-12 w-12 items-center justify-center rounded-xl mb-6 ${feature.iconBg}`}>
                                            <feature.icon className="h-6 w-6" aria-hidden="true" />
                                        </div>
                                        <dt className="text-lg font-bold leading-7 text-slate-900 dark:text-white">
                                            {feature.name}
                                        </dt>
                                        <dd className="mt-2 flex flex-auto flex-col text-base leading-7 text-slate-600 dark:text-slate-400">
                                            <p className="flex-auto">{feature.description}</p>
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    </div>
                </div>

                {/* Final CTA */}
                <div className="relative isolate px-6 py-24 sm:py-32 lg:px-8 bg-slate-50 dark:bg-slate-900 overflow-hidden">
                     {/* Background blob */}
                    <div className="absolute inset-x-0 top-1/2 -z-10 -translate-y-1/2 transform-gpu overflow-hidden opacity-20 blur-3xl pointer-events-none" aria-hidden="true">
                         <div className="ml-[max(50%,38rem)] aspect-[1313/771] w-[82.0625rem] bg-gradient-to-tr from-[#ff80b5] to-[#9089fc]" style={{ clipPath: 'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)' }}></div>
                    </div>
                    
                    <div className="mx-auto max-w-2xl text-center">
                        <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                            Ready to contribute?
                        </h2>
                        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-slate-600 dark:text-slate-400">
                            Join hundreds of other organizations in shaping the national skills agenda. Your input matters.
                        </p>
                        <div className="mt-10 flex items-center justify-center gap-x-6">
                            <button
                                onClick={handleGetStarted}
                                disabled={!status.isOpen}
                                className={`
                                    rounded-lg px-8 py-4 text-base font-semibold text-white shadow-sm transition-all duration-200 transform
                                    ${status.isOpen 
                                        ? 'bg-indigo-600 hover:bg-indigo-500 hover:scale-105 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600' 
                                        : 'bg-slate-400 dark:bg-slate-600 cursor-not-allowed opacity-80'}
                                `}
                            >
                                {status.isOpen ? 'Start Your Submission' : 'Submissions Closed'}
                            </button>
                        </div>
                    </div>
                </div>
            </main>
            <footer className="text-center py-8 text-sm text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 relative z-10">
                <p>&copy; {new Date().getFullYear()} Ministry of Higher Education, Labour and Skills Development. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default LandingPage;
    