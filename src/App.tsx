import React, { useState, useEffect, Suspense } from 'react';
import { Routes, Route, useNavigate, Navigate, Outlet } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormData, OrganizationProfile, User, DirectoryOrg, TNRCycle } from './types';
import { getInitialSubmissionData } from './constants';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { useNotification } from './components/notifications/NotificationContext';
import SpinnerIcon from './components/icons/SpinnerIcon';

// Lazy load components for performance optimization
const SuccessScreen = React.lazy(() => import('./components/SuccessScreen'));
const Dashboard = React.lazy(() => import('./components/Dashboard'));
const SubmissionForm = React.lazy(() => import('./components/SubmissionForm'));
const LoginScreen = React.lazy(() => import('./components/LoginScreen'));
const OrganizationRegistration = React.lazy(() => import('./components/Step1Organization'));
const LandingPage = React.lazy(() => import('./components/LandingPage'));
const OtpVerification = React.lazy(() => import('./components/OtpVerification'));
const VerificationStatus = React.lazy(() => import('./components/VerificationStatus'));
const ResetPasswordScreen = React.lazy(() => import('./components/ResetPasswordScreen'));

// --- DB row types (shapes returned by Supabase queries) ---
type NameRow = { name: string };
type YearRow = { year: number };
type LocationRow = { atoll: string; island: string };
type NarrowFieldRow = { name: string; main_field: string };
type DetailedFieldRow = { name: string; narrow_field: string };
type SpecializationRow = { name: string; detailed_field_name: string };
type DirectoryRow = { id: string; name: string; type: string; sector: string; atoll: string; island: string; official_email_domains: string[] | null };
type CycleRow = { id: string; name: string; description: string | null; start_date: string; end_date: string; associated_training_years: number[] };
type OrgRelation = { id: string; name: string; sub_office_name: string | null; type: string; sector: string; atoll: string; island: string; verification_status: string | null; rejection_reason: string | null };
type TrainingReqRow = { id: string; main_field: string; narrow_field: string | null; detailed_field: string; specialization: string | null; occupation: string | null; training_type: string | null; qualification_level: string | null; target_group: string; trainee_count: number; preferred_years: string[]; status: string | null };
type SubmissionRow = { id: string; organization_id: string; submitted_at: string | null; justification: string | null; contact_name: string; contact_email: string; contact_phone: string; training_requirements: TrainingReqRow[] };

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// --- Data Fetching Functions ---

const fetchPublicData = async (supabase: SupabaseClient) => {
    const directoryPromise = supabase.from('organization_directory').select('id, name, type, sector, atoll, island, official_email_domains');
    
    // Fetch Active TNR Cycle
    const cyclePromise = supabase.from('tnr_cycles')
        .select('id, name, description, start_date, end_date, associated_training_years')
        .eq('is_active', true)
        .eq('status', 'active')
        .maybeSingle();

    const typesPromise = supabase.from('organization_types').select('name').order('id');
    const sectorsPromise = supabase.from('organization_sectors').select('name').order('id');
    const locationsPromise = supabase.from('locations').select('atoll, island').order('atoll').order('island');
    const mainFieldsPromise = supabase.from('main_training_fields').select('name').order('id');
    // Fetch narrow fields
    const narrowFieldsPromise = supabase.from('narrow_training_fields').select('name, main_field').order('name');
    // Detailed fields now linked to narrow_field
    const detailedFieldsPromise = supabase.from('detailed_training_fields').select('name, narrow_field').order('narrow_field').order('name');
    const qualLevelsPromise = supabase.from('qualification_levels').select('name').order('id');
    const targetGroupsPromise = supabase.from('target_groups').select('name').order('id');
    const trainingYearsPromise = supabase.from('training_years').select('year').order('year', { ascending: true });
    
    // Attempt to fetch specializations, but don't fail if the table doesn't exist yet
    const specializationsPromise = supabase.from('specializations').select('name, detailed_field_name').order('name')
        .then(
            res => ({ data: res.data, error: null }),
            () => ({ data: [] as SpecializationRow[], error: null })
        );

    const results = await Promise.all([
        directoryPromise, cyclePromise, typesPromise, sectorsPromise,
        locationsPromise, mainFieldsPromise, narrowFieldsPromise, detailedFieldsPromise, qualLevelsPromise, targetGroupsPromise,
        trainingYearsPromise, specializationsPromise
    ]);
    
    // Check errors for critical data only (first 11)
    const criticalErrors = results.slice(0, 11).map(r => r.error).filter(Boolean);
    if (criticalErrors.length > 0) throw criticalErrors[0];

    const directoryData   = results[0].data  as DirectoryRow[]     | null;
    const cycleData       = results[1].data  as CycleRow           | null;
    const typesData       = results[2].data  as NameRow[]          | null;
    const sectorsData     = results[3].data  as NameRow[]          | null;
    const locationsData   = results[4].data  as LocationRow[]      | null;
    const mainFieldsData  = results[5].data  as NameRow[]          | null;
    const narrowFieldsData    = results[6].data  as NarrowFieldRow[]   | null;
    const detailedFieldsData  = results[7].data  as DetailedFieldRow[] | null;
    const qualLevelsData      = results[8].data  as NameRow[]          | null;
    const targetGroupsData    = results[9].data  as NameRow[]          | null;
    const trainingYearsData   = results[10].data as YearRow[]          | null;
    const specializationsData = results[11].data as SpecializationRow[] | null;

    const organizationDirectory = (directoryData || []).map((org: DirectoryRow) => ({
      ...org,
      officialEmailDomains: org.official_email_domains,
      location: { atoll: org.atoll, island: org.island }
    }));

    const activeCycle: TNRCycle | null = cycleData ? {
        id: cycleData.id,
        name: cycleData.name,
        description: cycleData.description,
        startDate: new Date(cycleData.start_date),
        endDate: new Date(cycleData.end_date),
        associatedTrainingYears: cycleData.associated_training_years || []
    } : null;

    const locations = (locationsData || []).reduce((acc: Record<string, string[]>, loc: LocationRow) => {
        if (!acc[loc.atoll]) acc[loc.atoll] = [];
        acc[loc.atoll].push(loc.island);
        return acc;
    }, {});

    const narrowTrainingFields = (narrowFieldsData || []).map((field: NarrowFieldRow) => ({
        name: field.name,
        mainField: field.main_field
    }));

    const detailedTrainingFields = (detailedFieldsData || []).map((field: DetailedFieldRow) => ({
        name: field.name,
        narrowField: field.narrow_field
    }));

    const specializations = (specializationsData || []).map((spec: SpecializationRow) => ({
        name: spec.name,
        detailedFieldName: spec.detailed_field_name
    }));

    return {
        organizationDirectory,
        activeCycle,
        organizationTypes: (typesData || []).map((item: NameRow) => item.name),
        organizationSectors: (sectorsData || []).map((item: NameRow) => item.name),
        locations,
        mainTrainingFields: (mainFieldsData || []).map((item: NameRow) => item.name),
        narrowTrainingFields,
        detailedTrainingFields,
        specializations,
        qualificationLevels: (qualLevelsData || []).map((item: NameRow) => item.name),
        targetGroups: (targetGroupsData || []).map((item: NameRow) => item.name),
        trainingYears: (trainingYearsData || []).map((item: YearRow) => item.year.toString()),
    };
};

const fetchOrganizationProfile = async (
  supabase: SupabaseClient, 
  user: User | null, 
  organizationDirectory: DirectoryOrg[]
): Promise<OrganizationProfile | null> => {
  if (!user) return null;
  
  const { data: { user: currentUser } } = await supabase.auth.getUser();
  if (!currentUser || !currentUser.email) return null;

  // Strategy 1: Check if user is already a member of an organization
  const { data: membership, error: membershipError } = await supabase
    .from('organization_members')
    .select(`
      organization_id,
      organizations (
        id, name, sub_office_name, type, sector, atoll, island, verification_status, rejection_reason
      )
    `)
    .eq('user_id', currentUser.id)
    .limit(1)
    .single();

  if (membershipError && membershipError.code !== 'PGRST116') {
    // Non-fatal: user simply has no membership record yet
  }

  if (membership && membership.organizations) {
    const org = membership.organizations as unknown as OrgRelation;
    return {
      id: org.id,
      name: org.name,
      subOfficeName: org.sub_office_name,
      type: org.type,
      sector: org.sector,
      location: { atoll: org.atoll, island: org.island },
      verificationStatus: (org.verification_status as OrganizationProfile['verificationStatus']) ?? undefined,
      rejectionReason: org.rejection_reason ?? undefined,
    };
  }
  
  return null; // No profile found, user needs to register
};

const fetchSubmissions = async (supabase: SupabaseClient, orgProfile: OrganizationProfile | null | undefined): Promise<FormData[]> => {
    if (!orgProfile) return [];

    // 1. Find all organization profiles with the same parent name.
    const { data: allOrgProfiles, error: profilesError } = await supabase
        .from('organizations')
        .select('id, name, sub_office_name, type, sector, atoll, island')
        .eq('name', orgProfile.name);

    if (profilesError) throw profilesError;
    if (!allOrgProfiles || allOrgProfiles.length === 0) return [];
    
    const profileIds = allOrgProfiles.map(p => p.id);

    // 2. Fetch submissions for all found profiles.
    const { data: submissionsData, error } = await supabase.from('submissions').select('*, training_requirements(*)').in('organization_id', profileIds);
    if (error) throw error;
    if (!submissionsData) return [];

    type OrgProfileFromDB = {
        id: string;
        name: string;
        sub_office_name?: string | null;
        type: string;
        sector: string;
        atoll: string;
        island: string;
    };

    // Create a lookup map for profiles by their ID for efficient mapping.
    const profilesById = new Map<string, OrgProfileFromDB>(allOrgProfiles.map(p => [p.id, p]));

    return (submissionsData as SubmissionRow[]).map((sub: SubmissionRow) => {
        const submissionProfile = profilesById.get(sub.organization_id);
        if (!submissionProfile) {
            return null;
        }

        const orgDisplayName = submissionProfile.sub_office_name ? `${submissionProfile.name} - ${submissionProfile.sub_office_name}` : submissionProfile.name;
        
        return {
            submissionId: sub.id, 
            submissionDate: sub.submitted_at,
            organizationName: orgDisplayName,
            organizationType: submissionProfile.type, 
            organizationSector: submissionProfile.sector, 
            organizationLocation: { atoll: submissionProfile.atoll, island: submissionProfile.island },
            trainingRequirements: (sub.training_requirements || []).map((req: TrainingReqRow) => ({
                id: req.id, mainField: req.main_field, narrowField: req.narrow_field ?? '', detailedField: req.detailed_field,
                specialization: req.specialization ?? '', occupation: req.occupation ?? '',
                qualificationLevel: req.qualification_level ?? '', targetGroup: req.target_group,
                traineeCount: req.trainee_count, preferredYears: req.preferred_years,
                status: req.status ?? 'submitted',
            })),
            justification: sub.justification, contactName: sub.contact_name,
            contactEmail: sub.contact_email, contactPhone: sub.contact_phone,
        };
    }).filter(s => s !== null) as FormData[];
};

const LoadingScreen = () => (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
        <SpinnerIcon className="w-8 h-8 animate-spin text-indigo-500" />
        <p className="mt-4 text-lg">Loading...</p>
    </div>
);


const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(() => {
    // Read the hash synchronously before Supabase's async _initialize() clears it.
    // Implicit-flow recovery URLs look like: #access_token=xxx&type=recovery
    const params = new URLSearchParams(window.location.hash.slice(1));
    return params.get('type') === 'recovery';
  });
  const [verificationData, setVerificationData] = useState<{ name: string; email: string; } | null>(null);
  
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addNotification } = useNotification();

  useEffect(() => {
    setIsAuthLoading(true);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        const currentUser = session?.user;
        if (event === 'PASSWORD_RECOVERY') {
            if (currentUser) {
                setUser({
                    name: currentUser.user_metadata?.full_name || currentUser.email!,
                    email: currentUser.email!,
                    provider: 'google'
                });
            }
            setRecoveryMode(true);
            setIsAuthLoading(false);
            return;
        }
        if (currentUser) {
            setUser({
                name: currentUser.user_metadata?.full_name || currentUser.email!,
                email: currentUser.email!,
                provider: 'google' // Placeholder
            });
        } else {
            setUser(null);
            queryClient.clear(); // Clear all query cache on logout
        }
        setIsAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, [queryClient]);
  
  const { data: publicData, error: publicError, isLoading: isPublicDataLoading } = useQuery({
      queryKey: ['publicData'],
      queryFn: () => fetchPublicData(supabase),
      staleTime: 1000 * 60 * 60, // 1 hour
  });

  const { data: organizationProfile, error: profileError, isLoading: isProfileLoading } = useQuery({
      queryKey: ['organizationProfile', user?.email],
      queryFn: () => fetchOrganizationProfile(supabase, user, publicData!.organizationDirectory),
      enabled: !!user && !!publicData, // Enable only when user and public data are available
  });

  const { data: submissions, error: submissionsError } = useQuery({
      queryKey: ['submissions', organizationProfile?.id],
      queryFn: () => fetchSubmissions(supabase, organizationProfile),
      enabled: !!organizationProfile,
  });

  useEffect(() => {
      const error = publicError || profileError || submissionsError;
      if (error) {
          addNotification({
            type: 'error',
            title: 'Data Load Error',
            message: "There was a problem loading application data. Please refresh the page.",
          });
      }
  }, [publicError, profileError, submissionsError, addNotification]);
  
  const handleStartVerification = async (name: string, email: string) => {
    try {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { data: { full_name: name } } });
      if (error) throw error;
      addNotification({
        type: 'success',
        title: 'OTP Sent',
        message: `A verification code has been sent to ${email}. Check your inbox (and spam folder).`,
      });
      setVerificationData({ name, email });
      navigate('/verify-otp');
    } catch (error: unknown) {
      addNotification({
        type: 'error',
        title: 'OTP Error',
        message: error instanceof Error ? error.message : "Failed to send verification code. Please try again.",
      });
    }
  };

  const handleOtpVerify = async (otp: string) => {
     if (!verificationData) return false;
     try {
       const { error } = await supabase.auth.verifyOtp({ email: verificationData.email, token: otp, type: 'email' });
       if (error) throw error;
       setVerificationData(null);
       return true;
     } catch(error: unknown) {
       addNotification({
        type: 'error',
        title: 'Verification Failed',
        message: error instanceof Error ? error.message : "Invalid OTP or it has expired. Please try again.",
       });
       return false;
     }
  };
  
  const handleProfileRegister = async (profileData: Omit<OrganizationProfile, 'id'>) => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) throw new Error("User not found");

      const profileToInsert = {
        owner_id: currentUser.id, // Still keep for backwards compatibility
        name: profileData.name,
        sub_office_name: profileData.subOfficeName,
        type: profileData.type,
        sector: profileData.sector,
        atoll: profileData.location.atoll,
        island: profileData.location.island,
        verification_status: 'pending_verification',
        source: 'self_registered',
      };

      const { error } = await supabase
        .from('organizations')
        .insert(profileToInsert)
        .select()
        .single();
        
      if (error) throw error;
      
      // The trigger automatically adds the user as owner to organization_members
      
      await queryClient.invalidateQueries({ queryKey: ['organizationProfile', user?.email] });
      addNotification({
        type: 'success',
        title: 'Registration Submitted',
        message: "Your organization has been registered and is pending review by the Ministry.",
      });
      navigate('/dashboard');
    } catch (error: unknown) {
      addNotification({
        type: 'error',
        title: 'Registration Failed',
        message: error instanceof Error ? error.message : "Failed to save your organization's profile. Please try again.",
      });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    addNotification({
        type: 'info',
        title: 'Logged Out',
        message: "You have been successfully logged out.",
    });
    navigate('/');
  };

  const handleUpdatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    await supabase.auth.signOut();
    setRecoveryMode(false);
  };

  const handleNewSubmission = async (submissionData: Omit<FormData, 'organizationName' | 'organizationType' | 'organizationSector' | 'organizationLocation' | 'submissionId' | 'submissionDate'>) => {
    if (!organizationProfile) return;
    const activeCycle = publicData?.activeCycle;
    
    if (!activeCycle) {
         addNotification({
            type: 'error',
            title: 'Submission Failed',
            message: "There is no active submission cycle available.",
        });
        return;
    }

    try {
        const { trainingRequirements, ...submissionDetails } = submissionData;
        const { data: newSubmission, error: submissionError } = await supabase
          .from('submissions')
          .insert({ 
            justification: submissionDetails.justification, contact_name: submissionDetails.contactName,
            contact_email: submissionDetails.contactEmail, contact_phone: submissionDetails.contactPhone,
            organization_id: organizationProfile.id,
            tnr_cycle_id: activeCycle.id
          }).select().single();
        if (submissionError) throw submissionError;
        
        if (trainingRequirements.length > 0) {
            // Check for new detailed fields and create pending records
            for (const req of trainingRequirements) {
              const { data: existingField, error: fieldCheckError } = await supabase
                .from('detailed_training_fields')
                .select('id, status')
                .eq('name', req.detailedField)
                .eq('narrow_field', req.narrowField) // Changed to narrow_field check
                .maybeSingle();
              
              if (fieldCheckError) throw fieldCheckError;

              if (!existingField) {
                // Create new pending detailed field
                const { error: newFieldError } = await supabase
                  .from('detailed_training_fields')
                  .insert({
                    name: req.detailedField,
                    narrow_field: req.narrowField, // Link to narrow field
                    status: 'pending'
                  });
                
                if (newFieldError) throw newFieldError;
              }
            }

            const requirementsToInsert = trainingRequirements.map(req => ({ 
                submission_id: newSubmission.id,
                main_field: req.mainField,
                narrow_field: req.narrowField,
                detailed_field: req.detailedField,
                specialization: req.specialization,
                occupation: req.occupation,
                qualification_level: req.qualificationLevel, target_group: req.targetGroup,
                trainee_count: req.traineeCount,
                preferred_years: req.preferredYears
            }));
            const { error: reqError } = await supabase.from('training_requirements').insert(requirementsToInsert);
            if (reqError) {
                await supabase.from('submissions').delete().eq('id', newSubmission.id);
                throw reqError;
            }

            // Fire-and-forget confirmation email
            const orgDisplayName = organizationProfile.subOfficeName
                ? `${organizationProfile.name} - ${organizationProfile.subOfficeName}`
                : organizationProfile.name;
            supabase.functions.invoke('send-submission-confirmation', {
                body: {
                    to: submissionDetails.contactEmail,
                    orgName: orgDisplayName,
                    submissionId: newSubmission.id,
                    cycleName: activeCycle.name,
                    contactName: submissionDetails.contactName,
                    requirements: trainingRequirements.map(r => ({
                        specialization: r.specialization,
                        detailedField: r.detailedField,
                        targetGroup: r.targetGroup,
                        traineeCount: r.traineeCount,
                        preferredYears: r.preferredYears,
                    })),
                }
            }).catch(() => {});
        }
        await queryClient.invalidateQueries({ queryKey: ['submissions', organizationProfile.id] });
        await queryClient.invalidateQueries({ queryKey: ['publicData'] });
        addNotification({
            type: 'success',
            title: 'Submission Received',
            message: 'Your training needs have been successfully submitted.',
        });
        navigate('/dashboard/success');
    } catch (error: unknown) {
        addNotification({
            type: 'error',
            title: 'Submission Failed',
            message: error instanceof Error ? error.message : "There was a problem saving your submission. Please try again.",
        });
    }
  };
  
  const ProtectedRoutes = () => {
    if (!user) return <Navigate to="/login" replace />;
    if (isProfileLoading) {
      return <LoadingScreen />;
    }
    if (!organizationProfile) return <Navigate to="/register" replace />;
    if (organizationProfile.verificationStatus === 'pending_verification') {
      return (
        <Suspense fallback={<LoadingScreen />}>
          <VerificationStatus status="pending" orgName={organizationProfile.name} onLogout={handleLogout} />
        </Suspense>
      );
    }
    if (organizationProfile.verificationStatus === 'rejected') {
      return (
        <Suspense fallback={<LoadingScreen />}>
          <VerificationStatus status="rejected" orgName={organizationProfile.name} reason={organizationProfile.rejectionReason} onLogout={handleLogout} />
        </Suspense>
      );
    }
    return (
        <Suspense fallback={<LoadingScreen />}>
            <Outlet />
        </Suspense>
    );
  };

  const isLoading = isAuthLoading || isPublicDataLoading;

  if (recoveryMode) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <ResetPasswordScreen onUpdatePassword={handleUpdatePassword} />
      </Suspense>
    );
  }

  if (isLoading) {
      return <LoadingScreen />;
  }

  const activeCycle = publicData?.activeCycle || null;

  // Filter training years if the active cycle has specific associated years
  let availableTrainingYears = publicData?.trainingYears || [];
  if (activeCycle && activeCycle.associatedTrainingYears && activeCycle.associatedTrainingYears.length > 0) {
      const allowedYears = activeCycle.associatedTrainingYears.map(String);
      availableTrainingYears = availableTrainingYears.filter((y: string) => allowedYears.includes(y));
  }

  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/" element={
          user ? <Navigate to="/dashboard" /> : <LandingPage onGetStarted={() => navigate('/login')} activeCycle={activeCycle} />
        }/>
        <Route path="/login" element={
          user ? <Navigate to="/dashboard" /> : <LoginScreen onStartVerification={handleStartVerification} onBackToHome={() => navigate('/')} />
        }/>
        <Route path="/verify-otp" element={
          !verificationData ? <Navigate to="/login" replace /> :
          <OtpVerification
            email={verificationData.email}
            onVerifySuccess={handleOtpVerify}
            onBack={() => { setVerificationData(null); navigate('/login'); }}
            onResend={async () => handleStartVerification(verificationData!.name, verificationData!.email)}
          />
        }/>
        <Route path="/register" element={
          !user ? <Navigate to="/login" replace /> :
          <OrganizationRegistration
            user={user}
            onRegister={handleProfileRegister}
            directory={publicData?.organizationDirectory || []}
            organizationTypes={publicData?.organizationTypes || []}
            organizationSectors={publicData?.organizationSectors || []}
            locations={publicData?.locations || {}}
            onLogout={handleLogout}
          />
        }/>

        <Route element={<ProtectedRoutes />}>
          <Route path="/dashboard" element={
            <Dashboard
              organizationProfile={organizationProfile!}
              submissions={submissions || []}
              onNew={() => navigate('/dashboard/new-submission')}
              onLogout={handleLogout}
              activeCycle={activeCycle}
              supabase={supabase}
            />
          } />
          <Route path="/dashboard/new-submission" element={
            <SubmissionForm
              organizationProfile={organizationProfile!}
              onSubmit={handleNewSubmission}
              onCancel={() => navigate('/dashboard')}
              initialData={getInitialSubmissionData()}
              activeCycle={activeCycle}
              mainTrainingFields={publicData?.mainTrainingFields || []}
              narrowTrainingFields={publicData?.narrowTrainingFields || []}
              detailedTrainingFields={publicData?.detailedTrainingFields || []}
              specializations={publicData?.specializations || []}
              qualificationLevels={publicData?.qualificationLevels || []}
              targetGroups={publicData?.targetGroups || []}
              trainingYears={availableTrainingYears}
            />
          } />
          <Route path="/dashboard/success" element={
            <SuccessScreen
              onNew={() => navigate('/dashboard/new-submission')}
              onViewDashboard={() => navigate('/dashboard')}
            />
          } />
        </Route>
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default App;