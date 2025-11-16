import React from 'react';
import { getSubmissionStatus } from '../constants';
import DocumentTextIcon from './icons/DocumentTextIcon';
import Squares2x2Icon from './icons/Squares2x2Icon';
import AdjustmentsHorizontalIcon from './icons/AdjustmentsHorizontalIcon';
import UserPlusIcon from './icons/UserPlusIcon';
import ClipboardDocumentListIcon from './icons/ClipboardDocumentListIcon';
import ChartBarIcon from './icons/ChartBarIcon';
import CalendarIcon from './icons/CalendarIcon';

interface SubmissionPeriod {
    start: Date | null;
    end: Date | null;
}

interface LandingPageProps {
    onGetStarted: () => void;
    submissionPeriod: SubmissionPeriod;
}

const features = [
  {
    name: 'Streamlined Submission',
    description: 'A guided, multi-step form makes submitting detailed requirements easy and efficient.',
    icon: DocumentTextIcon,
  },
  {
    name: 'Centralized Dashboard',
    description: "Manage your organization's profile and track all past submissions in one secure place.",
    icon: Squares2x2Icon,
  },
  {
    name: 'Customizable Fields',
    description: 'Detail specific training needs, from MNQF levels to target groups and preferred years.',
    icon: AdjustmentsHorizontalIcon,
  },
   {
    name: 'Secure Registration',
    description: 'Verify your organization with your official work email for secure and authorized access.',
    icon: UserPlusIcon,
  },
  {
    name: 'Consolidated History',
    description: 'Easily review, search, and access all your historical submissions at any time.',
    icon: ClipboardDocumentListIcon,
  },
  {
    name: 'Data-Driven Insights',
    description: 'Contribute to a national database that informs policy and funding for skills development.',
    icon: ChartBarIcon,
  },
];

const SubmissionStatusBanner: React.FC<{ onGetStarted: () => void; submissionPeriod: SubmissionPeriod }> = ({ onGetStarted, submissionPeriod }) => {
    const submissionStatus = getSubmissionStatus(submissionPeriod.start, submissionPeriod.end);
    
    if (!submissionStatus.isOpen) {
        return (
            <div className="bg-slate-100 dark:bg-slate-800/50 border-y border-slate-200 dark:border-slate-700">
                <div className="mx-auto max-w-7xl px-6 py-16 sm:py-20 lg:px-8 text-center">
                    <CalendarIcon className="mx-auto h-12 w-12 text-slate-400" />
                    <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">{submissionStatus.shortMessage}</h2>
                    <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-slate-400">{submissionStatus.message}</p>
                </div>
            </div>
        )
    }

    const urgencyStyles = submissionStatus.variant === 'warning' 
        ? 'from-yellow-50 via-amber-50 to-orange-50 dark:from-yellow-500/10 dark:via-amber-500/10 dark:to-orange-500/10' 
        : 'from-indigo-50 via-purple-50 to-sky-50 dark:from-indigo-500/10 dark:via-purple-500/10 dark:to-sky-500/10';
    
    const textStyles = submissionStatus.variant === 'warning' 
        ? 'text-yellow-900 dark:text-yellow-200'
        : 'text-indigo-900 dark:text-indigo-200';
    
    const subtextStyles = submissionStatus.variant === 'warning'
        ? 'text-yellow-800 dark:text-yellow-300'
        : 'text-indigo-700 dark:text-indigo-300';

    return (
        <div className={`bg-gradient-to-br ${urgencyStyles} border-y border-slate-200 dark:border-slate-700`}>
            <div className="mx-auto max-w-7xl px-6 py-16 sm:py-20 lg:px-8 text-center">
                <h2 className={`text-3xl font-bold tracking-tight ${textStyles} sm:text-4xl`}>{submissionStatus.shortMessage}</h2>
                <p className={`mt-4 text-lg leading-8 ${subtextStyles}`}>
                    The portal is open for all organizations to submit their Training Needs Requirements.
                </p>
                {submissionStatus.daysRemaining !== null && submissionStatus.daysRemaining <= 14 && (
                    <div className="mt-6">
                        <p className="text-xl font-medium text-slate-700 dark:text-slate-300">Deadline: {submissionStatus.deadline}</p>
                        <p className="mt-1 text-2xl font-bold tracking-tight text-red-600 dark:text-red-400 animate-pulse">
                            Only {submissionStatus.daysRemaining} {submissionStatus.daysRemaining === 1 ? 'day' : 'days'} left!
                        </p>
                    </div>
                )}
                <div className="mt-8">
                    <button
                        onClick={onGetStarted}
                        className="rounded-md bg-indigo-600 px-8 py-4 text-base font-semibold text-white shadow-lg hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-all duration-200 transform hover:scale-105"
                    >
                        Submit Your Requirements
                    </button>
                </div>
            </div>
        </div>
    )
};

const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, submissionPeriod }) => {
    const submissionStatus = getSubmissionStatus(submissionPeriod.start, submissionPeriod.end);
    
    return (
        <div className="bg-white dark:bg-slate-900 font-sans text-slate-800 dark:text-slate-200">
            <main>
                {/* Hero */}
                <div className="relative isolate pt-14">
                    <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80" aria-hidden="true">
                        <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-[#808eff] to-[#59c2ff] opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" style={{ clipPath: 'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)' }}></div>
                    </div>
                    <div className="py-16 sm:py-24 lg:pb-40">
                        <div className="mx-auto max-w-7xl px-6 lg:px-8">
                            <div className="mx-auto max-w-3xl text-center">
                                <img
                                    className="mx-auto h-24 w-auto"
                                    src="https://wxjqgufljgcfbojdaebj.supabase.co/storage/v1/object/public/downloads/Ministry%20logo.png"
                                    alt="Ministry of Higher Education, Labour and Skills Development Logo"
                                />
                                <p className="mt-4 text-lg font-medium tracking-tight text-slate-700 dark:text-slate-300 sm:text-xl">
                                    Ministry of Higher Education, Labour and Skills Development
                                </p>
                                <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
                                    National Training Needs Collection System
                                </h1>
                                <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-400">
                                    A unified portal for organizations to submit training requirements, helping shape the future of skills development in the Maldives.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Submission Status Banner */}
                <SubmissionStatusBanner onGetStarted={onGetStarted} submissionPeriod={submissionPeriod} />

                {/* Features Section */}
                <div className="mx-auto mt-32 max-w-7xl px-6 sm:mt-40 lg:px-8">
                    <div className="mx-auto max-w-2xl lg:mx-0">
                        <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Everything You Need in One Platform</h2>
                        <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-400">
                            Our system simplifies the process of collecting and managing training needs, ensuring your organization's voice is heard in national planning.
                        </p>
                    </div>
                    <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
                        <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-3">
                            {features.map((feature) => (
                                <div key={feature.name} className="flex flex-col p-6 rounded-2xl bg-slate-50/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:shadow-xl transition-all">
                                    <dt className="flex items-center gap-x-3 text-base font-semibold leading-7 text-slate-900 dark:text-white">
                                        <div className="h-10 w-10 flex-none rounded-lg bg-indigo-100 dark:bg-indigo-500/10 flex items-center justify-center">
                                            <feature.icon className="h-6 w-6 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                                        </div>
                                        {feature.name}
                                    </dt>
                                    <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-slate-600 dark:text-slate-400">
                                        <p className="flex-auto">{feature.description}</p>
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </div>

                {/* Final CTA Section */}
                <div className="relative isolate mt-32 px-6 py-32 sm:mt-40 sm:py-40 lg:px-8">
                     <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80" aria-hidden="true">
                        <div className="relative left-[calc(50%+3rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 bg-gradient-to-tr from-[#9089fc] to-[#43e794] opacity-20 sm:left-[calc(50%+36rem)] sm:w-[72.1875rem]" style={{ clipPath: 'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)' }}></div>
                    </div>
                    <div className="mx-auto max-w-2xl text-center">
                        <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                            {submissionStatus.isOpen ? "Ready to contribute?" : "Get ready for the next cycle"}
                        </h2>
                        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-slate-600 dark:text-slate-400">
                           {submissionStatus.isOpen 
                                ? "Your input is crucial for national skills development planning. Submit your requirements today to make an impact." 
                                : "The submission portal is currently closed. We look forward to your valuable contributions in the next cycle."}
                        </p>
                        <div className="mt-10 flex items-center justify-center gap-x-6">
                            <button
                                onClick={onGetStarted}
                                disabled={!submissionStatus.isOpen}
                                className="rounded-md bg-indigo-600 px-5 py-3 text-base font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {submissionStatus.isOpen ? "Submit Requirements Now" : "Submissions Closed"}
                            </button>
                        </div>
                    </div>
                </div>
            </main>
            <footer className="text-center py-6 text-sm text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
                <p>&copy; {new Date().getFullYear()} Ministry of Higher Education, Labour and Skills Development. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default LandingPage;