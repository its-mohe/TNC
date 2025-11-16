import React, { useState, useEffect } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import TrashIcon from './icons/TrashIcon';
import SpinnerIcon from './icons/SpinnerIcon';
import { useNotification } from './notifications/NotificationContext';

interface Member {
  id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
  profiles: {
    full_name: string;
    email: string;
  } | null;
}

interface MemberManagementProps {
  organizationId: string;
  supabase: SupabaseClient;
}

const MemberManagement: React.FC<MemberManagementProps> = ({ 
  organizationId, 
  supabase 
}) => {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addNotification } = useNotification();

  useEffect(() => {
    fetchMembers();
  }, [organizationId]);

  const fetchMembers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('organization_members')
      .select(`
        *,
        profiles (
          full_name,
          email
        )
      `)
      .eq('organization_id', organizationId);

    if (error) {
      console.error('Error fetching members:', error);
      addNotification({ type: 'error', title: 'Fetch Error', message: 'Could not load organization members.' });
    } else {
      setMembers((data as any) || []);
    }
    setLoading(false);
  };

  const addMember = async () => {
    if (!newMemberEmail.trim()) return;
    setIsSubmitting(true);
    try {
      const { data: profile, error: profileError } = await supabase.from('profiles').select('id').eq('email', newMemberEmail).single();

      if (profileError || !profile) {
          addNotification({ type: 'error', title: 'Invitation Failed', message: 'A user with this email does not exist in the system.' });
          setIsSubmitting(false);
          return;
      }

      const { error: insertError } = await supabase.from('organization_members').insert({
          organization_id: organizationId,
          user_id: profile.id,
          role: 'member'
      });

      if (insertError) throw insertError;

      addNotification({ type: 'success', title: 'Member Added', message: `${newMemberEmail} has been added to the organization.` });
      setNewMemberEmail('');
      fetchMembers();
    } catch (error: any) {
      console.error('Error adding member:', error);
      addNotification({ type: 'error', title: 'Invitation Failed', message: error.message || 'An unexpected error occurred.' });
    }
    setIsSubmitting(false);
  };

  const updateMemberRole = async (memberId: string, newRole: string) => {
    const { error } = await supabase
      .from('organization_members')
      .update({ role: newRole })
      .eq('id', memberId);

    if (error) {
      console.error('Error updating role:', error);
      addNotification({ type: 'error', title: 'Update Failed', message: 'Could not update member role.' });
    } else {
      addNotification({ type: 'success', title: 'Role Updated', message: 'Member role has been successfully updated.' });
      fetchMembers();
    }
  };

  const removeMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to remove this member from the organization?')) return;

    const { error } = await supabase
      .from('organization_members')
      .delete()
      .eq('id', memberId);

    if (error) {
      console.error('Error removing member:', error);
      addNotification({ type: 'error', title: 'Removal Failed', message: 'Could not remove member.' });
    } else {
      addNotification({ type: 'info', title: 'Member Removed', message: 'The member has been removed from the organization.' });
      fetchMembers();
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
      <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Organization Members</h3>
      
      <div className="mb-6 flex flex-col sm:flex-row gap-2">
        <label htmlFor="new-member-email" className="sr-only">New member email</label>
        <input
          id="new-member-email"
          type="email"
          value={newMemberEmail}
          onChange={(e) => setNewMemberEmail(e.target.value)}
          placeholder="Enter member's email to add"
          className="flex-grow block w-full rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2 text-sm border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
          disabled={isSubmitting}
        />
        <button
          onClick={addMember}
          disabled={isSubmitting || !newMemberEmail.trim()}
          className="inline-flex justify-center items-center rounded-lg border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors disabled:opacity-50"
        >
          {isSubmitting ? <><SpinnerIcon className="animate-spin -ml-1 mr-2 h-4 w-4" /> Adding...</> : 'Add Member'}
        </button>
      </div>

      <div className="space-y-3">
        {loading ? (
             <div className="flex items-center justify-center p-4">
                <SpinnerIcon className="animate-spin h-5 w-5 text-indigo-600 mr-3" />
                <span className="text-slate-500 dark:text-slate-400">Loading members...</span>
            </div>
        ): members.length > 0 ? members.map((member) => (
          <div
            key={member.id}
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <div className="mb-2 sm:mb-0">
              <div className="font-medium text-slate-900 dark:text-slate-100">{member.profiles?.full_name || 'N/A'}</div>
              <div className="text-sm text-slate-500 dark:text-slate-400">{member.profiles?.email}</div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={member.role}
                onChange={(e) => updateMemberRole(member.id, e.target.value)}
                className="block w-full rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-2 py-1.5 text-sm border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
                <option value="owner">Owner</option>
              </select>
              <button
                onClick={() => removeMember(member.id)}
                className="p-2 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-500 hover:bg-red-100 dark:hover:bg-red-500/10 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-500 transition-colors"
                aria-label={`Remove ${member.profiles?.full_name}`}
              >
                <TrashIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        )) : <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-4">No other members in this organization.</p>}
      </div>
    </div>
  );
};

export default MemberManagement;