
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SupabaseClient } from '@supabase/supabase-js';
import { FormData, OrganizationProfile, TNRCycle } from '../types';
import { getSubmissionStatus } from '../constants';
import PlusIcon from './icons/PlusIcon';
import ChevronRightIcon from './icons/ChevronRightIcon';
import InboxStackIcon from './icons/InboxStackIcon';
import LogoutIcon from './icons/LogoutIcon';
import SearchIcon from './icons/SearchIcon';
import ConfirmationModal from './ConfirmationModal';
import CalendarIcon from './icons/CalendarIcon';
import BriefcaseIcon from './icons/BriefcaseIcon';
import UsersIcon from './icons/UsersIcon';
import Pagination from './Pagination';

interface DashboardProps {
  organizationProfile: OrganizationProfile;
  submissions: FormData[];
  onNew: () => void;
  onLogout: () => void;
  activeCycle: TNRCycle | null;
  supabase: SupabaseClient;
}

const ITEMS_PER_PAGE = 5;

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
    submitted:  { bg: 'bg-slate-100 dark:bg-slate-700',    text: 'text-slate-600 dark:text-slate-300',   label: 'Submitted' },
    reviewed:   { bg: 'bg-blue-100 dark:bg-blue-500/20',   text: 'text-blue-700 dark:text-blue-300',     label: 'Reviewed' },
    matched:    { bg: 'bg-amber-100 dark:bg-amber-500/20', text: 'text-amber-700 dark:text-amber-300',   label: 'Matched' },
    fulfilled:  { bg: 'bg-green-100 dark:bg-green-500/20', text: 'text-green-700 dark:text-green-300',   label: 'Fulfilled' },
};

const StatusBadge: React.FC<{ status?: string }> = ({ status = 'submitted' }) => {
    const style = STATUS_STYLES[status] ?? STATUS_STYLES.submitted;
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${style.bg} ${style.text}`}>
            {style.label}
        </span>
    );
};

const DetailItem: React.FC<{ label: string; value: React.ReactNode; isSubtle?: boolean }> = ({ label, value, isSubtle = false }) => (
    <div className={`px-4 py-4 sm:px-6 sm:grid sm:grid-cols-3 sm:gap-4 ${isSubtle ? '' : 'even:bg-slate-50 dark:even:bg-slate-700/50'}`}>
        <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100 sm:mt-0 sm:col-span-2 font-medium">{value || <span className="text-slate-400 dark:text-slate-500">Not provided</span>}</dd>
    </div>
);


const SubmissionDetail: React.FC<{ submission: FormData, id: string }> = ({ submission, id }) => (
    <div id={id} className="p-4 sm:p-6 bg-slate-50 dark:bg-slate-800/50 rounded-b-2xl border-t border-slate-200 dark:border-slate-700">
        {/* Training Requirements Section */}
        <div>
            <h4 className="text-base font-bold text-indigo-700 dark:text-indigo-400">Training Requirements ({submission.trainingRequirements.length})</h4>
            <div className="mt-4 space-y-4">
            {submission.trainingRequirements.map((req, index) => (
                <div key={req.id} className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-800">
                    <div className="p-4 bg-white dark:bg-slate-800 flex items-center justify-between gap-2">
                      <h5 className="font-semibold text-slate-800 dark:text-slate-100">Requirement #{index + 1}: <span className="text-indigo-600 dark:text-indigo-400">{req.detailedField}</span></h5>
                      <StatusBadge status={req.status} />
                    </div>
                    <dl className="border-t border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-700">
                        <DetailItem label="Specialization" value={req.specialization} />
                        <DetailItem label="Occupation" value={req.occupation} />
                        <DetailItem label="Main Field" value={req.mainField} />
                        <DetailItem label="Narrow Field" value={req.narrowField} />
                        <DetailItem label="Detailed Field" value={req.detailedField} />
                        <DetailItem label="Qualification Level" value={req.qualificationLevel} />
                        <DetailItem label="Target Group" value={req.targetGroup} />
                        <DetailItem label="Number of Trainees" value={req.traineeCount} />
                        <DetailItem label="Preferred Years" value={req.preferredYears.join(', ')} />
                    </dl>
                </div>
            ))}
            </div>
        </div>

        {/* Justification Section */}
        <div className="mt-6">
            <h4 className="text-base font-bold text-indigo-700 dark:text-indigo-400">Justification & Contact</h4>
            <div className="mt-4 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-800">
                <dl className="divide-y divide-slate-200 dark:divide-slate-700">
                    <DetailItem label="Justification" value={<p className="whitespace-pre-wrap">{submission.justification || 'Not provided'}</p>} />
                    <DetailItem label="Contact Name" value={submission.contactName} />
                    <DetailItem label="Contact Email" value={submission.contactEmail} />
                    <DetailItem label="Contact Phone" value={submission.contactPhone} />
                </dl>
            </div>
        </div>
    </div>
);

const StatsCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode }> = ({ title, value, icon }) => (
    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 flex items-center gap-4">
        <div className="flex-shrink-0 h-12 w-12 flex items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            {icon}
        </div>
        <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        </div>
    </div>
);


const Dashboard: React.FC<DashboardProps> = ({ organizationProfile, submissions, onNew, onLogout, activeCycle, supabase }) => {
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>('');
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);
  
  const submissionStatus = getSubmissionStatus(activeCycle);

  const statusStyles = {
      success: {
          container: 'bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20',
          text: 'text-green-800 dark:text-green-300',
          icon: 'text-green-500 dark:text-green-400',
      },
      warning: {
          container: 'bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/20',
          text: 'text-yellow-800 dark:text-yellow-300',
          icon: 'text-yellow-500 dark:text-yellow-400',
      },
      danger: {
          container: 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20',
          text: 'text-red-800 dark:text-red-300',
          icon: 'text-red-500 dark:text-red-400',
      },
  };

  const currentStatusStyle = statusStyles[submissionStatus.variant];

  const toggleDetails = (submissionId: string) => {
    setSelectedSubmissionId(prevId => prevId === submissionId ? null : submissionId);
  }

  const sortedSubmissions = useMemo(() => 
    [...submissions].sort((a, b) => new Date(b.submissionDate!).getTime() - new Date(a.submissionDate!).getTime()),
    [submissions]
  );

  const filteredSubmissions = useMemo(() => sortedSubmissions.filter(submission => {
    if (!debouncedSearchQuery.trim()) return true;
    const query = debouncedSearchQuery.toLowerCase();

    const inJustification = submission.justification?.toLowerCase().includes(query);

    const inRequirements = submission.trainingRequirements.some(req =>
        (req.mainField?.toLowerCase() || '').includes(query) ||
        (req.narrowField?.toLowerCase() || '').includes(query) ||
        (req.detailedField?.toLowerCase() || '').includes(query) ||
        (req.specialization?.toLowerCase() || '').includes(query)
    );

    return inJustification || inRequirements;
  }), [sortedSubmissions, debouncedSearchQuery]);

  
  const totalPages = Math.ceil(filteredSubmissions.length / ITEMS_PER_PAGE);
  
  const paginatedSubmissions = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredSubmissions.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [currentPage, filteredSubmissions]);

  const dashboardStats = useMemo(() => {
    const totalSubmissions = submissions.length;
    const totalRequirements = submissions.reduce((acc, sub) => acc + sub.trainingRequirements.length, 0);
    const totalTrainees = submissions.reduce((acc, sub) => 
        acc + sub.trainingRequirements.reduce((reqAcc, req) => reqAcc + (req.traineeCount || 0), 0), 
    0);
    return { totalSubmissions, totalRequirements, totalTrainees };
  }, [submissions]);


  return (
    <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-900">
      <ConfirmationModal
        isOpen={isLogoutConfirmOpen}
        onClose={() => setIsLogoutConfirmOpen(false)}
        onConfirm={onLogout}
        title="Confirm Logout"
        message="Are you sure you want to log out?"
        confirmButtonText="Log Out"
        cancelButtonText="Cancel"
        variant="danger"
      />
      <header className="bg-white/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 backdrop-blur-md sticky top-0 z-40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Dashboard</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage your organization's profile and TNR submissions.</p>
          </div>
          <div className="flex items-center gap-4">
             <button
                onClick={() => setIsLogoutConfirmOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
             >
                <LogoutIcon className="w-5 h-5" />
                <span>Logout</span>
             </button>
            <button
              onClick={onNew}
              disabled={!submissionStatus.isOpen}
              title={!submissionStatus.isOpen ? submissionStatus.shortMessage : 'Create a new TNR submission'}
              className="inline-flex items-center gap-2 rounded-lg border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <PlusIcon className="w-5 h-5" />
              <span>New Submission</span>
            </button>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto space-y-8">
            <div className={`rounded-2xl border ${currentStatusStyle.container} p-4 shadow-md`}>
                <div className="flex items-center">
                    <div className="flex-shrink-0">
                        <CalendarIcon className={`h-6 w-6 ${currentStatusStyle.icon}`} aria-hidden="true" />
                    </div>
                    <div className="ml-3 flex-1 md:flex md:justify-between">
                        <p className={`text-sm font-medium ${currentStatusStyle.text}`}>{submissionStatus.message}</p>
                    </div>
                </div>
            </div>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <StatsCard 
                    title="Total Submissions" 
                    value={dashboardStats.totalSubmissions}
                    icon={<InboxStackIcon className="w-6 h-6" />}
                />
                <StatsCard 
                    title="Total Requirements" 
                    value={dashboardStats.totalRequirements}
                    icon={<BriefcaseIcon className="w-6 h-6" />}
                />
                <StatsCard 
                    title="Total Trainees Requested" 
                    value={dashboardStats.totalTrainees}
                    icon={<UsersIcon className="w-6 h-6" />}
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
                <div className="xl:col-span-2 space-y-6">
                     <div className="flex justify-between items-center gap-4 flex-wrap pb-2">
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Past Submissions</h2>
                        {submissions.length > 0 && (
                            <div className="relative flex-grow sm:flex-grow-0 sm:w-64">
                                <label htmlFor="search" className="sr-only">Search past submissions</label>
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                    <SearchIcon className="h-5 w-5 text-slate-400" aria-hidden="true" />
                                </div>
                                <input
                                    type="search"
                                    name="search"
                                    id="search"
                                    className="block w-full rounded-lg border-slate-300 dark:border-slate-600 py-2 pl-10 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400"
                                    placeholder="Search submissions..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        )}
                    </div>
                    <div className="space-y-6">
                        {submissions.length > 0 ? (
                        paginatedSubmissions.length > 0 ? (
                            paginatedSubmissions.map(submission => {
                                const isSelected = selectedSubmissionId === submission.submissionId;
                                const submissionDetailsId = `submission-details-${submission.submissionId}`;
                                const keyAreas = [...new Set(submission.trainingRequirements.map(r => r.mainField))].filter(Boolean);
                                const submissionDateFormatted = new Date(submission.submissionDate!).toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

                                return (
                                    <div key={submission.submissionId} className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 transition-shadow hover:shadow-xl">
                                        <div className="p-4 sm:p-6">
                                            <div className="flex items-start justify-between flex-wrap gap-2">
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-base font-medium text-indigo-600 dark:text-indigo-400 truncate" title={submission.organizationName}>
                                                        {submission.organizationName}
                                                    </p>
                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                                        Submitted on {submissionDateFormatted}
                                                    </p>
                                                </div>
                                                <p className="flex-shrink-0 mt-1 px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 dark:bg-blue-500/10 text-blue-800 dark:text-blue-300">
                                                    {submission.trainingRequirements.length} requirement(s)
                                                </p>
                                            </div>
                                            {keyAreas.length > 0 && (
                                                <div className="mt-3">
                                                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Key Areas</h4>
                                                    <div className="flex flex-wrap gap-2 mt-2">
                                                        {keyAreas.map(area => (
                                                            <span key={area} className="px-2 py-1 text-xs font-medium rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">{area}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-end">
                                                <button 
                                                    onClick={() => toggleDetails(submission.submissionId!)} 
                                                    className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                                                    aria-expanded={isSelected}
                                                    aria-controls={submissionDetailsId}
                                                >
                                                    {isSelected ? 'Hide Details' : 'View Full Details'}
                                                    <ChevronRightIcon className={`ml-1 h-5 w-5 transform transition-transform duration-200 ${isSelected ? 'rotate-90' : ''}`} />
                                                </button>
                                            </div>
                                        </div>
                                        {isSelected && <SubmissionDetail submission={submission} id={submissionDetailsId} />}
                                    </div>
                                )
                            })
                        ) : (
                            <div className="text-center bg-white dark:bg-slate-800 p-12 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
                                <SearchIcon className="mx-auto h-12 w-12 text-slate-400" />
                                <h3 className="mt-2 text-sm font-medium text-slate-900 dark:text-white">No Matching Submissions</h3>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your search for "{debouncedSearchQuery}" did not return any results.</p>
                                <div className="mt-6">
                                    <button
                                        onClick={() => setSearchQuery('')}
                                        type="button"
                                        className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                                    >
                                        Clear Search
                                    </button>
                                </div>
                            </div>
                        )
                        ) : (
                            <div className="text-center bg-white dark:bg-slate-800 p-12 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
                                <InboxStackIcon className="mx-auto h-12 w-12 text-slate-400" />
                                <h3 className="mt-2 text-sm font-medium text-slate-900 dark:text-white">No submissions yet</h3>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Get started by creating a new submission.</p>
                                <div className="mt-6">
                                    <button
                                        onClick={onNew}
                                        type="button"
                                        className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                        disabled={!submissionStatus.isOpen}
                                    >
                                        <PlusIcon className="-ml-0.5 mr-1.5 h-5 w-5" />
                                        Create New Submission
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                    {totalPages > 1 && (
                      <div className="mt-8">
                        <Pagination
                          currentPage={currentPage}
                          totalPages={totalPages}
                          onPageChange={setCurrentPage}
                          totalItems={filteredSubmissions.length}
                          itemsPerPage={ITEMS_PER_PAGE}
                        />
                      </div>
                    )}
                </div>
                <div className="space-y-6">
                    {/* Organization Profile Display */}
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
                        {organizationProfile.subOfficeName ? (
                            <>
                                <h2 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">{organizationProfile.subOfficeName}</h2>
                                <p className="text-lg font-medium text-indigo-600 dark:text-indigo-400">{organizationProfile.name}</p>
                            </>
                        ) : (
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">{organizationProfile.name}</h2>
                        )}
                        <div className="mt-4 border-t border-slate-200 dark:border-slate-700 -mx-6">
                            <dl>
                                <DetailItem label="Org. Type" value={organizationProfile.type} isSubtle />
                                <DetailItem label="Sector" value={organizationProfile.sector} isSubtle />
                                <DetailItem label="Location" value={`${organizationProfile.location.island}, ${organizationProfile.location.atoll}`} isSubtle />
                            </dl>
                        </div>
                         <button
                            onClick={() => navigate('/register')}
                            className="w-full mt-4 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 transition-colors p-2 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20"
                        >
                            Register New Office / Branch
                        </button>
                    </div>
                </div>
            </div>
        </div>
      </main>
      <footer className="text-center py-6 text-sm text-slate-500 dark:text-slate-400">
        <p>&copy; {new Date().getFullYear()} Ministry of Higher Education, Labour and Skills Development. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Dashboard;
