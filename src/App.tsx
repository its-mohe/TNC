// Fix: Removed the triple-slash directive for Vite client types which was causing a "Cannot find type definition" error.
// This is likely due to a project configuration issue that cannot be resolved in this file.
// Fix: Imported `useState` and `useEffect` from `react` to resolve hook-related errors.
import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, Navigate, Outlet } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormData, OrganizationProfile, User, DirectoryOrg } from './types';
import SuccessScreen from './components/SuccessScreen';
import Dashboard from './components/Dashboard';
import SubmissionForm from './components/SubmissionForm';
import LoginScreen from './components/LoginScreen';
import OrganizationRegistration from './components/Step1Organization';
import LandingPage from './components/LandingPage';
import OtpVerification from './components/OtpVerification';
import { getInitialSubmissionData } from './constants';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { useNotification } from './components/notifications/NotificationContext';
import SpinnerIcon from './components/icons/SpinnerIcon';

// Fix: Cast `import.meta` to `any` to access Vite environment variables without TypeScript errors.
const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

interface SubmissionPeriod {
    start: Date | null;
    end: Date | null;
}

// --- Data Fetching Functions ---

const fetchPublicData = async (supabase: SupabaseClient) => {
    const directoryPromise = supabase.from('organization_directory').select('id, name, type, sector, employee_count, atoll, island, official_email_domains');
    const configPromise = supabase.from('app_config').select('value').eq('key', 'submission_period').maybeSingle();
    const typesPromise = supabase.from('organization_types').select('name').order('id');
    const sectorsPromise = supabase.from('organization_sectors').select('name').order('id');
    const rangesPromise = supabase.from('employee_count_ranges').select('name').order('id');
    const locationsPromise = supabase.from('locations').select('atoll, island').order('atoll').order('island');
    const mainFieldsPromise = supabase.from('main_training_fields').select('name').order('id');
    const detailedFieldsPromise = supabase.from('detailed_training_fields').select('name, main_field').order('main_field').order('name');
    const qualLevelsPromise = supabase.from('qualification_levels').select('name').order('id');
    const targetGroupsPromise = supabase.from('target_groups').select('name').order('id');
    const trainingYearsPromise = supabase.from('training_years').select('year').order('year', { ascending: true });


    const results = await Promise.all([
        directoryPromise, configPromise, typesPromise, sectorsPromise, rangesPromise,
        locationsPromise, mainFieldsPromise, detailedFieldsPromise, qualLevelsPromise, targetGroupsPromise,
        trainingYearsPromise
    ]);
    
    const errors = results.map(r => r.error).filter(Boolean);
    if (errors.length > 0) throw errors[0];

    const [
        { data: directoryData }, { data: configData }, { data: typesData }, { data: sectorsData }, { data: rangesData },
        { data: locationsData }, { data: mainFieldsData }, { data: detailedFieldsData }, { data: qualLevelsData }, { data: targetGroupsData },
        { data: trainingYearsData }
    ] = results;

    const organizationDirectory = (directoryData || []).map(org => ({
      ...org,
      employeeCount: org.employee_count,
      officialEmailDomains: org.official_email_domains,
      location: { atoll: org.atoll, island: org.island }
    }));

    const submissionPeriod = configData?.value
      ? { start: new Date(configData.value.start), end: new Date(configData.value.end) }
      : { start: null, end: null };

    const locations = (locationsData || []).reduce((acc: Record<string, string[]>, loc: { atoll: string, island: string }) => {
        if (!acc[loc.atoll]) acc[loc.atoll] = [];
        acc[loc.atoll].push(loc.island);
        return acc;
    }, {});

    const detailedTrainingFields = (detailedFieldsData || []).reduce((acc: Record<string, string[]>, field: { name: string, main_field: string }) => {
        if (!acc[field.main_field]) acc[field.main_field] = [];
        acc[field.main_field].push(field.name);
        return acc;
    }, {});

    return {
        organizationDirectory,
        submissionPeriod,
        organizationTypes: (typesData || []).map(item => item.name),
        organizationSectors: (sectorsData || []).map(item => item.name),
        employeeCountRanges: (rangesData || []).map(item => item.name),
        locations,
        mainTrainingFields: (mainFieldsData || []).map(item => item.name),
        detailedTrainingFields,
        qualificationLevels: (qualLevelsData || []).map(item => item.name),
        targetGroups: (targetGroupsData || []).map(item => item.name),
        trainingYears: (trainingYearsData || []).map(item => item.year.toString()),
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

  const userEmailDomain = currentUser.email.split('@')[1];
  if (!userEmailDomain) return null;

  // Strategy 1: Check if user is already a member of an organization
  const { data: membership, error: membershipError } = await supabase
    .from('organization_members')
    .select(`
      organization_id,
      organizations (
        id, name, sub_office_name, type, sector, employee_count, atoll, island
      )
    `)
    .eq('user_id', currentUser.id)
    .limit(1)
    .single();

  if (membershipError && membershipError.code !== 'PGRST116') {
    console.error('Error fetching membership:', membershipError);
  }

  if (membership && membership.organizations) {
    const org = membership.organizations as any;
    return {
      id: org.id,
      name: org.name,
      subOfficeName: org.sub_office_name,
      type: org.type,
      sector: org.sector,
      employeeCount: org.employee_count,
      location: { atoll: org.atoll, island: org.island }
    };
  }

  // Strategy 2: Find via Organization Directory (for users not yet members)
  const parentOrgFromDir = organizationDirectory.find(
    org => org.officialEmailDomains?.includes(userEmailDomain)
  );
  
  if (parentOrgFromDir) {
    const { data: profile, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('name', parentOrgFromDir.name)
      .limit(1)
      .single();
      
    if (error && error.code !== 'PGRST116') throw error;
    
    if (profile) {
      // Automatically add user to this organization
      await supabase
        .from('organization_members')
        .insert({
          organization_id: profile.id,
          user_id: currentUser.id,
          role: 'member'
        })
        .select()
        .single();

      return {
        id: profile.id,
        name: profile.name,
        subOfficeName: profile.sub_office_name,
        type: profile.type,
        sector: profile.sector,
        employeeCount: profile.employee_count,
        location: { atoll: profile.atoll, island: profile.island }
      };
    }
  }

  // Strategy 3: Find via other users with the same email domain (for non-directory orgs)
  const { data: domainUserProfiles, error: domainUsersError } = await supabase
    .from('profiles')
    .select('id')
    .like('email', `%@${userEmailDomain}`);
  
  if (domainUsersError) {
    console.warn("Could not query profiles by domain:", domainUsersError);
    return null;
  }
  
  if (domainUserProfiles && domainUserProfiles.length > 0) {
    const domainUserIds = domainUserProfiles.map(p => p.id);
    
    // Find organizations where domain users are members
    const { data: orgMemberships, error: orgError } = await supabase
      .from('organization_members')
      .select(`
        organization_id,
        organizations (
          id, name, sub_office_name, type, sector, employee_count, atoll, island
        )
      `)
      .in('user_id', domainUserIds)
      .limit(1)
      .single();
      
    if (orgError && orgError.code !== 'PGRST116') throw orgError;
    
    if (orgMemberships && orgMemberships.organizations) {
      const org = orgMemberships.organizations as any;
      
      // Automatically add this user to the organization
      await supabase
        .from('organization_members')
        .insert({
          organization_id: org.id,
          user_id: currentUser.id,
          role: 'member'
        })
        .select()
        .single();

      return {
        id: org.id,
        name: org.name,
        subOfficeName: org.sub_office_name,
        type: org.type,
        sector: org.sector,
        employeeCount: org.employee_count,
        location: { atoll: org.atoll, island: org.island }
      };
    }
  }
  
  return null; // No profile found, user needs to register
};

const fetchSubmissions = async (supabase: SupabaseClient, orgProfile: OrganizationProfile | null | undefined): Promise<FormData[]> => {
    if (!orgProfile) return [];

    // 1. Find all organization profiles with the same parent name.
    const { data: allOrgProfiles, error: profilesError } = await supabase
        .from('organizations')
        .select('id, name, sub_office_name, type, sector, employee_count, atoll, island')
        .eq('name', orgProfile.name);

    if (profilesError) throw profilesError;
    if (!allOrgProfiles || allOrgProfiles.length === 0) return [];
    
    const profileIds = allOrgProfiles.map(p => p.id);

    // 2. Fetch submissions for all found profiles.
    const { data: submissionsData, error } = await supabase.from('submissions').select('*, training_requirements(*)').in('organization_id', profileIds);
    if (error) throw error;
    if (!submissionsData) return [];

    // Fix: Define a type for organization profiles fetched from the database to
    // resolve errors where properties were being accessed on an 'unknown' type. This
    // ensures `submissionProfile` is correctly typed.
    type OrgProfileFromDB = {
        id: string;
        name: string;
        sub_office_name?: string | null;
        type: string;
        sector: string;
        employee_count: string;
        atoll: string;
        island: string;
    };

    // Create a lookup map for profiles by their ID for efficient mapping.
    const profilesById = new Map<string, OrgProfileFromDB>(allOrgProfiles.map(p => [p.id, p]));

    return submissionsData.map((sub: any) => {
        const submissionProfile = profilesById.get(sub.organization_id);
        // This case should ideally not happen if data integrity is maintained.
        if (!submissionProfile) {
            console.warn(`Could not find profile for submission with org ID: ${sub.organization_id}`);
            return null;
        }

        const orgDisplayName = submissionProfile.sub_office_name ? `${submissionProfile.name} - ${submissionProfile.sub_office_name}` : submissionProfile.name;
        
        return {
            submissionId: sub.id, 
            submissionDate: sub.submission_date, 
            organizationName: orgDisplayName,
            organizationType: submissionProfile.type, 
            organizationSector: submissionProfile.sector, 
            employeeCount: submissionProfile.employee_count,
            organizationLocation: { atoll: submissionProfile.atoll, island: submissionProfile.island },
            trainingRequirements: (sub.training_requirements || []).map((req: any) => ({
                id: req.id, mainField: req.main_field, detailedField: req.detailed_field,
                specialization: req.specialization, trainingType: req.training_type,
                qualificationLevel: req.qualification_level, targetGroup: req.target_group,
                traineeCount: req.trainee_count, preferredYears: req.preferred_years,
            })),
            justification: sub.justification, contactName: sub.contact_name,
            contactEmail: sub.contact_email, contactPhone: sub.contact_phone,
        };
    }).filter((s): s is FormData => s !== null); // Filter out nulls and satisfy TypeScript
};


const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [verificationData, setVerificationData] = useState<{ name: string; email: string; } | null>(null);
  
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addNotification } = useNotification();

  useEffect(() => {
    setIsAuthLoading(true);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        const currentUser = session?.user;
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
          console.error("Data fetching error:", error);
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
    } catch (error: any) {
      console.error("OTP sign-in error:", error);
      addNotification({
        type: 'error',
        title: 'OTP Error',
        message: error.message || "Failed to send verification code. Please try again.",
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
     } catch(error: any) {
       console.error("OTP verification error:", error);
       addNotification({
        type: 'error',
        title: 'Verification Failed',
        message: error.message || "Invalid OTP or it has expired. Please try again.",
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
        employee_count: profileData.employeeCount,
        atoll: profileData.location.atoll,
        island: profileData.location.island,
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
        title: 'Profile Registered',
        message: "Your organization's profile has been successfully created.",
      });
      navigate('/dashboard');
    } catch (error: any) {
      console.error("Failed to save organization profile:", error);
      addNotification({
        type: 'error',
        title: 'Registration Failed',
        message: error.message || "Failed to save your organization's profile. Please try again.",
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

  const handleNewSubmission = async (submissionData: Omit<FormData, 'organizationName' | 'organizationType' | 'organizationSector' | 'employeeCount' | 'organizationLocation' | 'submissionId' | 'submissionDate'>) => {
    if (!organizationProfile) return;
    try {
        const { trainingRequirements, ...submissionDetails } = submissionData;
        const { data: newSubmission, error: submissionError } = await supabase
          .from('submissions')
          .insert({ 
            justification: submissionDetails.justification, contact_name: submissionDetails.contactName,
            contact_email: submissionDetails.contactEmail, contact_phone: submissionDetails.contactPhone,
            organization_id: organizationProfile.id 
          }).select().single();
        if (submissionError) throw submissionError;
        
        if (trainingRequirements.length > 0) {
            // Check for new detailed fields and create pending records
            for (const req of trainingRequirements) {
              const { data: existingField, error: fieldCheckError } = await supabase
                .from('detailed_training_fields')
                .select('id, status')
                .eq('name', req.detailedField)
                .eq('main_field', req.mainField)
                .maybeSingle();
              
              if (fieldCheckError) throw fieldCheckError;

              if (!existingField) {
                // Create new pending detailed field
                const { error: newFieldError } = await supabase
                  .from('detailed_training_fields')
                  .insert({
                    name: req.detailedField,
                    main_field: req.mainField,
                    status: 'pending'
                  });
                
                if (newFieldError) throw newFieldError;
              }
            }

            const requirementsToInsert = trainingRequirements.map(req => ({ 
                submission_id: newSubmission.id, main_field: req.mainField, detailed_field: req.detailedField,
                specialization: req.specialization, training_type: req.trainingType,
                qualification_level: req.qualificationLevel, target_group: req.targetGroup,
                trainee_count: req.traineeCount, preferred_years: req.preferredYears
            }));
            const { error: reqError } = await supabase.from('training_requirements').insert(requirementsToInsert);
            if (reqError) {
                await supabase.from('submissions').delete().eq('id', newSubmission.id);
                throw reqError;
            }
        }
        await queryClient.invalidateQueries({ queryKey: ['submissions', organizationProfile.id] });
        await queryClient.invalidateQueries({ queryKey: ['publicData'] });
        addNotification({
            type: 'success',
            title: 'Submission Received',
            message: 'Your training needs have been successfully submitted.',
        });
        navigate('/dashboard/success');
    } catch (error: any) {
        console.error("Failed to save new submission:", error);
        addNotification({
            type: 'error',
            title: 'Submission Failed',
            message: error.message || "There was a problem saving your submission. Please try again.",
        });
    }
  };
  
  const ProtectedRoutes = () => {
    if (!user) return <Navigate to="/login" replace />;
    if (isProfileLoading) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
            <SpinnerIcon className="w-8 h-8 animate-spin text-indigo-500" />
            <p className="mt-4 text-lg">Loading Your Profile...</p>
        </div>
      );
    }
    if (!organizationProfile) return <Navigate to="/register" replace />;
    return <Outlet />;
  };

  const isLoading = isAuthLoading || isPublicDataLoading;

  if (isLoading) {
      return (
          <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
              <SpinnerIcon className="w-8 h-8 animate-spin text-indigo-500" />
              <p className="mt-4 text-lg">Loading Application...</p>
          </div>
      );
  }

  const submissionPeriod = publicData?.submissionPeriod || { start: null, end: null };

  return (
    <>
      <Routes>
        <Route path="/" element={
          user ? <Navigate to="/dashboard" /> : <LandingPage onGetStarted={() => navigate('/login')} submissionPeriod={submissionPeriod} />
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
            employeeCountRanges={publicData?.employeeCountRanges || []}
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
              submissionPeriod={submissionPeriod}
              supabase={supabase}
            />
          } />
          <Route path="/dashboard/new-submission" element={
            <SubmissionForm
              organizationProfile={organizationProfile!}
              onSubmit={handleNewSubmission}
              onCancel={() => navigate('/dashboard')}
              initialData={getInitialSubmissionData()}
              mainTrainingFields={publicData?.mainTrainingFields || []}
              detailedTrainingFields={publicData?.detailedTrainingFields || {}}
              qualificationLevels={publicData?.qualificationLevels || []}
              targetGroups={publicData?.targetGroups || []}
              trainingYears={publicData?.trainingYears || []}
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
    </>
  );
};

export default App;
