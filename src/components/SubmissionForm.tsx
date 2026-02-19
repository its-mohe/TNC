
import React, { useState, useCallback, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { FormData as FormDataType, OrganizationProfile, TNRCycle } from '../types';

const DRAFT_KEY = 'tnr_form_draft_v1';

const loadDraft = (): Partial<FormDataType> | null => {
    try {
        const saved = localStorage.getItem(DRAFT_KEY);
        return saved ? (JSON.parse(saved) as Partial<FormDataType>) : null;
    } catch {
        return null;
    }
};

const saveDraft = (data: unknown): void => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch { /* storage unavailable */ }
};

const clearDraft = (): void => {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* storage unavailable */ }
};
import ProgressBar from './ProgressBar';
import Step1Requirements from './Step1Requirements';
import Step2Contact from './Step2Contact';
import Step3Review from './Step3Review';
import ConfirmationModal from './ConfirmationModal';
import XIcon from './icons/XIcon';

interface SubmissionFormProps {
    organizationProfile: OrganizationProfile;
    onSubmit: (submissionData: Omit<FormDataType, 'organizationName' | 'organizationType' | 'organizationSector' | 'organizationLocation' | 'submissionId' | 'submissionDate'>) => void;
    onCancel: () => void;
    initialData: Omit<FormDataType, 'organizationName' | 'organizationType' | 'organizationSector' | 'organizationLocation'>;
    activeCycle: TNRCycle | null;
    mainTrainingFields: string[];
    narrowTrainingFields: { name: string; mainField: string }[];
    detailedTrainingFields: { name: string; narrowField: string }[];
    specializations: { name: string; detailedFieldName: string }[];
    qualificationLevels: string[];
    targetGroups: string[];
    trainingYears: string[];
}

const SubmissionForm: React.FC<SubmissionFormProps> = ({ 
    organizationProfile, 
    onSubmit, 
    onCancel, 
    initialData,
    activeCycle,
    mainTrainingFields,
    narrowTrainingFields,
    detailedTrainingFields,
    specializations,
    qualificationLevels,
    targetGroups,
    trainingYears,
}) => {
    const [currentStep, setCurrentStep] = useState(1);
    const [isSubmitConfirmModalOpen, setIsSubmitConfirmModalOpen] = useState(false);
    const [hasDraft, setHasDraft] = useState(false);

    const steps = ['Requirements', 'Justification', 'Review & Submit'];
    const totalSteps = steps.length;

    const savedDraft = loadDraft();
    const methods = useForm<FormDataType>({
        defaultValues: (savedDraft ?? initialData) as FormDataType,
        mode: 'onTouched',
    });

    // Persist draft on every change
    useEffect(() => {
        if (savedDraft) setHasDraft(true);
        const subscription = methods.watch((data) => saveDraft(data));
        return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [methods]);

    // Scroll to top when step changes
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [currentStep]);

    const handleNext = async () => {
        let isValid = false;
        if (currentStep === 1) {
            isValid = await methods.trigger("trainingRequirements");
        } else if (currentStep === 2) {
            isValid = await methods.trigger(["justification", "contactName", "contactEmail", "contactPhone"]);
        } else {
            isValid = true;
        }

        if (isValid) {
            setCurrentStep(prev => Math.min(prev + 1, totalSteps));
        }
    };
    const handleBack = useCallback(() => setCurrentStep(prev => Math.max(prev - 1, 1)), []);
    const goToStep = useCallback((step: number) => {
        if (step > 0 && step < currentStep) setCurrentStep(step);
    }, [currentStep]);

    const handleFormSubmit = (data: Omit<FormDataType, 'organizationName' | 'organizationType' | 'organizationSector' | 'organizationLocation' | 'submissionId' | 'submissionDate'>) => {
        clearDraft();
        setIsSubmitConfirmModalOpen(false);
        onSubmit(data);
    };

    const handleCancel = () => {
        clearDraft();
        onCancel();
    };

    const handleOpenSubmitConfirmation = () => {
        setIsSubmitConfirmModalOpen(true);
    };

    const renderStep = () => {
        switch (currentStep) {
            case 1:
                return (
                    <Step1Requirements
                        onNext={handleNext}
                        mainTrainingFields={mainTrainingFields}
                        narrowTrainingFields={narrowTrainingFields}
                        detailedTrainingFields={detailedTrainingFields}
                        specializations={specializations}
                        qualificationLevels={qualificationLevels}
                        targetGroups={targetGroups}
                        trainingYears={trainingYears}
                    />
                );
            case 2:
                return <Step2Contact 
                            onNext={handleNext} 
                            onBack={handleBack}
                        />;
            case 3:
                return <Step3Review organizationProfile={organizationProfile} onBack={handleBack} onSubmit={handleOpenSubmitConfirmation} goToStep={goToStep} />;
            default:
                return null;
        }
    };
    
    return (
        <FormProvider {...methods}>
            <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-900">
                <ConfirmationModal
                    isOpen={isSubmitConfirmModalOpen}
                    onClose={() => setIsSubmitConfirmModalOpen(false)}
                    onConfirm={methods.handleSubmit(handleFormSubmit)}
                    title="Ready to Submit?"
                    message="Please review your submission carefully. Once submitted, you won't be able to make any changes."
                    confirmButtonText="Confirm and Submit"
                    cancelButtonText="Cancel"
                />
                <header className="bg-white/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 backdrop-blur-md sticky top-0 z-40">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">New TNR Submission</h1>
                                {activeCycle && (
                                    <span className="inline-flex items-center rounded-md bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-400 ring-1 ring-inset ring-indigo-700/10 dark:ring-indigo-400/20">
                                        {activeCycle.name}
                                    </span>
                                )}
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Fill out the details for your new training requirement.</p>
                        </div>
                         <div className="flex items-center gap-3">
                            <button
                                onClick={handleCancel}
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
                            >
                                <XIcon className="w-5 h-5" />
                                <span>Cancel</span>
                            </button>
                        </div>
                    </div>
                </header>
                <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                    <div className="max-w-5xl mx-auto">
                        {hasDraft && (
                            <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
                                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>
                                <span>Draft restored from your last session.</span>
                                <button onClick={() => { methods.reset(initialData as FormDataType); clearDraft(); setHasDraft(false); }} className="ml-auto text-xs font-semibold underline hover:no-underline">Discard draft</button>
                            </div>
                        )}
                        <ProgressBar currentStep={currentStep} steps={steps} goToStep={goToStep} />
                        <div className="mt-12 bg-white dark:bg-slate-800 p-6 sm:p-10 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 transition-all duration-300">
                            <form onSubmit={e => e.preventDefault()}>
                                {renderStep()}
                            </form>
                        </div>
                    </div>
                </main>
                <footer className="text-center py-6 text-sm text-slate-500 dark:text-slate-400">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <p>&copy; {new Date().getFullYear()} Ministry of Higher Education, Labour and Skills Development. All rights reserved.</p>
                    </div>
                </footer>
            </div>
        </FormProvider>
    );
};

export default SubmissionForm;
