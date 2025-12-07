import React, { useState, useEffect, useCallback } from 'react';
import { Location, OrganizationProfile, User, DirectoryOrg } from '../types';
import SearchableSelect from './SearchableSelect';
import Tooltip from './Tooltip';
import SpinnerIcon from './icons/SpinnerIcon';
import ConfirmationModal from './ConfirmationModal';
import LogoutIcon from './icons/LogoutIcon';
import BuildingOfficeIcon from './icons/BuildingOfficeIcon';
import UsersIcon from './icons/UsersIcon';

interface OrganizationRegistrationProps {
  user: User;
  onRegister: (profile: Omit<OrganizationProfile, 'id'>) => void;
  onLogout: () => void;
  directory: DirectoryOrg[];
  organizationTypes: string[];
  organizationSectors: string[];
  locations: Record<string, string[]>;
}

const OrganizationRegistration: React.FC<OrganizationRegistrationProps> = ({ user, onRegister, onLogout, directory, organizationTypes, organizationSectors, locations }) => {
  const [formData, setFormData] = useState<Partial<OrganizationProfile & { subOfficeName: string }>>({
    name: '',
    subOfficeName: '',
    type: '',
    sector: '',
    location: { atoll: '', island: '' },
  });
  const [errors, setErrors] = useState<Record<string, React.ReactNode | null>>({});
  const [isOrgSelected, setIsOrgSelected] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isSubOfficeRegistration, setIsSubOfficeRegistration] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [orgCategory, setOrgCategory] = useState<'public' | 'private'>('public');
  
  const updateFormData = (data: Partial<OrganizationProfile & { subOfficeName: string }>) => {
    setFormData((prev) => ({ ...prev, ...data }));
  };
  
  const handleCategoryChange = (category: 'public' | 'private') => {
    if (category === orgCategory) return;
    
    setOrgCategory(category);
    // Reset form data when switching context to avoid carrying over invalid states
    setFormData({
        name: '',
        subOfficeName: '',
        type: '',
        sector: '',
        location: { atoll: '', island: '' },
    });
    setIsOrgSelected(false);
    setErrors({});
    setIsSubOfficeRegistration(false);
  };

  const handleNameInputChange = (name: string) => {
    // Only used for Public search
    const wasOrgSelected = isOrgSelected;
    const matchingOrg = directory.find(org => org.name === name);
    
    if (wasOrgSelected && !matchingOrg) {
        updateFormData({
            name,
            type: '',
            sector: '',
            location: { atoll: '', island: '' },
            subOfficeName: '',
        });
        setIsOrgSelected(false);
    } else {
        updateFormData({ name });
        if(matchingOrg) {
            handleOptionSelect(matchingOrg);
        } else {
            setIsOrgSelected(false);
        }
    }
  }

  const handlePrivateNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      updateFormData({ name: e.target.value });
      // In private mode, we don't select from directory, so we don't lock fields
      setIsOrgSelected(false); 
  };

  const handleOptionSelect = (selectedOrg: DirectoryOrg) => {
    setIsLoading(true);
    // Use a small timeout to allow the loading spinner to be visible, providing clear feedback
    setTimeout(() => {
        const baseUpdate = {
            name: selectedOrg.name,
            type: selectedOrg.type,
            sector: selectedOrg.sector,
        };

        if (isSubOfficeRegistration) {
            updateFormData({
                ...baseUpdate,
                location: { atoll: '', island: '' },
            });
        } else {
            updateFormData({
                ...baseUpdate,
                location: selectedOrg.location,
            });
        }

        setIsOrgSelected(true);
        setErrors({});
        setIsLoading(false);
    }, 300);
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    updateFormData({ [e.target.name]: e.target.value });
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    const newLocation: Location = { ...(formData.location as Location), [name]: value };
    if (name === 'atoll') {
      newLocation.island = '';
    }
    updateFormData({ location: newLocation });
  };

  const validate = useCallback(() => {
    const newErrors: Record<string, React.ReactNode> = {};
    let isValid = true;
    if (!formData.name?.trim()) { newErrors.name = "Organization name is required."; isValid = false; }
    if (isSubOfficeRegistration && !formData.subOfficeName?.trim()) { newErrors.subOfficeName = "Branch/Office name is required."; isValid = false; }
    if (!formData.type) { newErrors.type = "Please select an organization type."; isValid = false; }
    if (!formData.sector) { newErrors.sector = "Please select a primary sector."; isValid = false; }
    if (!formData.location?.atoll || !formData.location?.island) {
        newErrors.location = "Location (atoll and island) is required.";
        isValid = false;
    }

    // Only validate domain if it's a Public/Directory selected org
    if (isValid && isOrgSelected && orgCategory === 'public') { 
        const selectedOrg = directory.find(org => org.name === formData.name);
        if (selectedOrg?.officialEmailDomains?.length) {
            const userEmailDomain = user.email.split('@')[1];
            if (!selectedOrg.officialEmailDomains.includes(userEmailDomain)) {
                newErrors.name = (
                  <span className="flex items-center">
                    {`Verification Failed: Your email domain (@${userEmailDomain}) is not authorized.`}
                    <Tooltip text="Ensure you are logged in with your official work email (e.g., 'your.name@company.com') to register this organization." />
                  </span>
                );
                isValid = false;
            }
        }
    }

    setErrors(newErrors);
    return isValid;
  }, [formData, isSubOfficeRegistration, user, isOrgSelected, directory, orgCategory]);

  useEffect(() => {
    if (hasAttemptedSubmit) {
      validate();
    }
  }, [formData, hasAttemptedSubmit, validate]);


  const handleRegister = () => {
    setHasAttemptedSubmit(true);
    if (validate()) {
        setIsLoading(true);
        const profile: Omit<OrganizationProfile, 'id'> = {
            name: formData.name!,
            type: formData.type!,
            sector: formData.sector!,
            location: formData.location!,
            ...(isSubOfficeRegistration && { subOfficeName: formData.subOfficeName! }),
        };
        onRegister(profile);
    }
  }

  const getBorderClass = (fieldName: string) => {
    return errors[fieldName] ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300 dark:border-slate-600';
  }
  
  const getDisabledClass = (disabled: boolean) => {
      return disabled ? 'bg-slate-100 dark:bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100';
  }

  const formInputStyles = `block w-full rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2.5 text-base placeholder-slate-400 dark:placeholder-slate-500`;
  
  // Fields are disabled only if we have selected a public org from the directory.
  // In private mode, isOrgSelected is always false, so fields are always editable.
  const isFieldsDisabled = isOrgSelected && orgCategory === 'public';
  const isBranchFieldsDisabled = isFieldsDisabled && !isSubOfficeRegistration;
  const isIslandDisabled = isBranchFieldsDisabled || !formData.location?.atoll;


  return (
    <div className="min-h-screen font-sans text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-900">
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
      <header className="bg-white dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 backdrop-blur-md sticky top-0 z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Complete Profile</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Welcome, {user.name}! Let's get your organization set up.</p>
            </div>
            <button
                onClick={() => setIsLogoutConfirmOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
            >
                <LogoutIcon className="w-5 h-5" />
                Logout
            </button>
        </div>
      </header>
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="max-w-3xl mx-auto bg-white dark:bg-slate-800/50 p-6 sm:p-10 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Organization Details</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
                Please select your organization category and enter your details.
            </p>

            <fieldset disabled={isLoading} className="mt-8 space-y-6">
                {/* Category Selection */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Organization Category</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => handleCategoryChange('public')}
                      className={`relative flex items-center p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                        orgCategory === 'public'
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 ring-1 ring-indigo-600'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className={`p-2 rounded-lg mr-4 ${orgCategory === 'public' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                        <BuildingOfficeIcon className="w-6 h-6" />
                      </div>
                      <div>
                        <p className={`font-semibold ${orgCategory === 'public' ? 'text-indigo-900 dark:text-indigo-100' : 'text-slate-900 dark:text-white'}`}>
                          Public / State Owned
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Ministries, Councils, SOEs</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCategoryChange('private')}
                      className={`relative flex items-center p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                        orgCategory === 'private'
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 ring-1 ring-indigo-600'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className={`p-2 rounded-lg mr-4 ${orgCategory === 'private' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                        <UsersIcon className="w-6 h-6" />
                      </div>
                      <div>
                        <p className={`font-semibold ${orgCategory === 'private' ? 'text-indigo-900 dark:text-indigo-100' : 'text-slate-900 dark:text-white'}`}>
                          Private / NGO
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Companies, Associations, etc.</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Organization Name Input */}
                <div>
                  {orgCategory === 'public' ? (
                      <SearchableSelect
                        id="organizationName"
                        label={<>{isSubOfficeRegistration ? "Parent Organization Name" : "Organization Name"}<span className="text-red-500 ml-1">*</span></>}
                        options={directory}
                        value={formData.name || ''}
                        onInputChange={handleNameInputChange}
                        onOptionSelect={handleOptionSelect}
                        errorMessage={errors.name || undefined}
                        placeholder="Search for your organization..."
                      />
                  ) : (
                      <div>
                        <label htmlFor="privateOrgName" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                           {isSubOfficeRegistration ? "Parent Organization Name" : "Organization Name"}<span className="text-red-500 ml-1">*</span>
                        </label>
                        <input
                            type="text"
                            id="privateOrgName"
                            value={formData.name || ''}
                            onChange={handlePrivateNameChange}
                            className={`mt-1 ${formInputStyles} ${getBorderClass('name')}`}
                            placeholder="Enter full organization name"
                        />
                        {errors.name && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.name}</p>}
                      </div>
                  )}
                  {orgCategory === 'public' && !isOrgSelected && !formData.name && (
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        Cannot find your public organization? Please contact support or try "Private" if applicable.
                      </p>
                  )}
                </div>

                <div className="relative flex items-start">
                    <div className="flex h-6 items-center">
                        <input
                            id="isSubOffice"
                            name="isSubOffice"
                            type="checkbox"
                            checked={isSubOfficeRegistration}
                            onChange={(e) => setIsSubOfficeRegistration(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-600 bg-white dark:bg-slate-900 dark:checked:bg-indigo-600"
                        />
                    </div>
                    <div className="ml-3 text-sm leading-6">
                        <label htmlFor="isSubOffice" className="font-medium text-slate-900 dark:text-slate-100 cursor-pointer">
                            This is a registration for a specific branch, department, or island office.
                        </label>
                    </div>
                </div>

                {isSubOfficeRegistration && (
                     <div>
                        <label htmlFor="subOfficeName" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Branch/Department/Island Office Name<span className="text-red-500 ml-1">*</span></label>
                        <input
                            type="text"
                            id="subOfficeName"
                            name="subOfficeName"
                            value={formData.subOfficeName}
                            onChange={handleChange}
                            className={`mt-1 ${formInputStyles} ${getDisabledClass(false)} ${getBorderClass('subOfficeName')}`}
                            placeholder="e.g., Addu City Branch"
                            aria-invalid={!!errors.subOfficeName}
                            aria-describedby={errors.subOfficeName ? 'subOfficeName-error' : undefined}
                        />
                        {errors.subOfficeName && <p id="subOfficeName-error" className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.subOfficeName}</p>}
                    </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="type" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Organization Type<span className="text-red-500 ml-1">*</span></label>
                        <select id="type" name="type" value={formData.type} onChange={handleChange} disabled={isFieldsDisabled} 
                          className={`mt-1 ${formInputStyles} ${getBorderClass('type')} ${getDisabledClass(isFieldsDisabled)}`}
                          aria-invalid={!!errors.type}
                          aria-describedby={errors.type ? 'type-error' : undefined}
                        >
                            <option value="">Select a type</option>
                            {organizationTypes.map(type => <option key={type} value={type}>{type}</option>)}
                        </select>
                        {errors.type && <p id="type-error" className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.type}</p>}
                    </div>
                    <div>
                        <label htmlFor="sector" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Primary Sector<span className="text-red-500 ml-1">*</span></label>
                        <select id="sector" name="sector" value={formData.sector} onChange={handleChange} disabled={isFieldsDisabled}
                         className={`mt-1 ${formInputStyles} ${getBorderClass('sector')} ${getDisabledClass(isFieldsDisabled)}`}
                         aria-invalid={!!errors.sector}
                         aria-describedby={errors.sector ? 'sector-error' : undefined}
                        >
                            <option value="">Select a sector</option>
                            {organizationSectors.map(sector => <option key={sector} value={sector}>{sector}</option>)}
                        </select>
                        {errors.sector && <p id="sector-error" className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.sector}</p>}
                    </div>
                </div>
                <div className={`pt-4`}>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {isSubOfficeRegistration ? 'Branch/Office Location' : 'Head Office Location'}<span className="text-red-500 ml-1">*</span>
                    </label>
                    <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                         <div>
                            <label htmlFor="atoll" className="block text-xs font-medium text-slate-600 sr-only">Atoll</label>
                            <select id="atoll" name="atoll" value={formData.location?.atoll} onChange={handleLocationChange} disabled={isBranchFieldsDisabled}
                              className={`mt-1 ${formInputStyles} ${getBorderClass('location')} ${getDisabledClass(isBranchFieldsDisabled)}`}
                              aria-invalid={!!errors.location}
                              aria-describedby={errors.location ? 'location-error' : undefined}
                            >
                              <option value="">Select an atoll</option>
                              {Object.keys(locations).map(atoll => <option key={atoll} value={atoll}>{atoll}</option>)}
                            </select>
                          </div>
                          <div>
                            <label htmlFor="island" className="block text-xs font-medium text-slate-600 sr-only">Island</label>
                            <select id="island" name="island" value={formData.location?.island} onChange={handleLocationChange} disabled={isIslandDisabled}
                              className={`mt-1 ${formInputStyles} ${getBorderClass('location')} ${getDisabledClass(isIslandDisabled)}`}
                              aria-invalid={!!errors.location}
                              aria-describedby={errors.location ? 'location-error' : undefined}
                            >
                              <option value="">Select an island</option>
                              {formData.location?.atoll && locations[formData.location.atoll] && locations[formData.location.atoll].map(island => (
                                <option key={island} value={island}>{island}</option>
                              ))}
                            </select>
                          </div>
                    </div>
                    {errors.location && <p id="location-error" className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.location}</p>}
                </div>
            </fieldset>
            <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                <button 
                    onClick={handleRegister} 
                    disabled={isLoading}
                    className="inline-flex items-center justify-center rounded-lg border border-transparent bg-indigo-600 px-8 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors disabled:opacity-75 disabled:cursor-wait"
                >
                  {isLoading ? (
                    <>
                        <SpinnerIcon className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
                        Saving...
                    </>
                  ) : (
                    'Save and Continue'
                  )}
                </button>
            </div>
        </div>
      </main>
       <footer className="text-center py-6 text-sm text-slate-500 dark:text-slate-400">
         <p>&copy; {new Date().getFullYear()} Ministry of Higher Education, Labour and Skills Development. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default OrganizationRegistration;