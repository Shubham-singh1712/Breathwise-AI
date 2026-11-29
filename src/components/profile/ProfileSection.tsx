'use client';

import React, { useEffect, useState } from 'react';
import { useProfile } from './ProfileContext';
import { UserProfileSchema } from '@/lib/schemas';
import { CommuteMethod, OutdoorActivityLevel, UserProfile } from '@/lib/types';
import { 
  UserCheck, 
  RotateCcw, 
  Save, 
  HeartHandshake, 
  Bike, 
  Home, 
  SlidersHorizontal,
  Info,
  CheckCircle,
  Download,
  Trash2
} from 'lucide-react';

export function ProfileSection() {
  const { profile, updateProfile, resetProfile, user, register, login, logout } = useProfile();
  const [formData, setFormData] = useState<UserProfile>(profile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');
  const [householdName, setHouseholdName] = useState('');
  const [householdInviteEmail, setHouseholdInviteEmail] = useState('');
  const [selectedHouseholdId, setSelectedHouseholdId] = useState('');
  const [households, setHouseholds] = useState<Array<{ id: string; name: string; member_count: number }>>([]);
  const [pendingInvitations, setPendingInvitations] = useState<Array<{ id: string; household_name: string; status: string }>>([]);
  const [householdMessage, setHouseholdMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    setFormData(profile);
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setHouseholds([]);
      setPendingInvitations([]);
      return;
    }
    void fetch('/api/households')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (data?.households) setHouseholds(data.households);
      })
      .catch(() => {
        setHouseholdMessage({ type: 'error', text: 'Unable to load households right now.' });
      });
    void fetch('/api/households/invitations')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (data?.invitations) {
          setPendingInvitations(data.invitations.filter((invitation: { status: string }) => invitation.status === 'pending'));
        }
      })
      .catch(() => {
        setHouseholdMessage({ type: 'error', text: 'Unable to load household invitations right now.' });
      });
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSaveSuccess(false);

    const validation = UserProfileSchema.safeParse(formData);
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach((err) => {
        const path = err.path.join('.');
        fieldErrors[path] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    updateProfile(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  const handleReset = () => {
    resetProfile();
    setFormData(profile);
    setErrors({});
    setSaveSuccess(false);
  };

  const handleAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthError('');
    const result =
      authMode === 'register'
        ? await register(authEmail, authPassword, authName)
        : await login(authEmail, authPassword);
    if (!result.ok) setAuthError(result.error || 'Authentication failed');
  };

  const handleCreateHousehold = async (event: React.FormEvent) => {
    event.preventDefault();
    setHouseholdMessage(null);
    if (!householdName.trim()) return;
    try {
      const response = await fetch('/api/households', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: householdName.trim() }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        setHouseholdMessage({ type: 'error', text: errData?.error || 'Could not create household.' });
        return;
      }
      setHouseholdName('');
      const refresh = await fetch('/api/households');
      if (refresh.ok) setHouseholds((await refresh.json()).households);
      setHouseholdMessage({ type: 'success', text: 'Household created.' });
    } catch {
      setHouseholdMessage({ type: 'error', text: 'Network error while creating household.' });
    }
  };

  const handleInviteHouseholdMember = async (event: React.FormEvent) => {
    event.preventDefault();
    setHouseholdMessage(null);
    if (!selectedHouseholdId || !householdInviteEmail.trim()) {
      setHouseholdMessage({ type: 'error', text: 'Select a household and enter a member email.' });
      return;
    }
    try {
      const response = await fetch('/api/households/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          householdId: selectedHouseholdId,
          email: householdInviteEmail.trim(),
        }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        setHouseholdMessage({ type: 'error', text: errData?.error || 'Could not send household invitation.' });
        return;
      }
      setHouseholdInviteEmail('');
      setHouseholdMessage({ type: 'success', text: 'Household invitation sent.' });
    } catch {
      setHouseholdMessage({ type: 'error', text: 'Network error while sending invitation.' });
    }
  };

  const handleAcceptHouseholdInvitation = async (invitationId: string) => {
    setHouseholdMessage(null);
    try {
      const response = await fetch('/api/households/invitations/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationId }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        setHouseholdMessage({ type: 'error', text: errData?.error || 'Could not accept invitation.' });
        return;
      }
      setPendingInvitations((invitations) => invitations.filter((invitation) => invitation.id !== invitationId));
      const refresh = await fetch('/api/households');
      if (refresh.ok) setHouseholds((await refresh.json()).households);
      setHouseholdMessage({ type: 'success', text: 'Joined household.' });
    } catch {
      setHouseholdMessage({ type: 'error', text: 'Network error while accepting invitation.' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300 text-white">
      {/* Header Banner */}
      <div className="bg-[#0e1633]/85 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3.5 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 font-mono">
                Personalization & Settings
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold font-sans text-white tracking-tight">
                Lifestyle & Health Sensitivity Profile
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                Tailor pollution exposure warnings and low-emission routines to your specific household and commute.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-2xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </button>
          </div>
        </div>

        {/* Minimalist Data Privacy Disclosure Notice */}
        <div className="mt-5 p-4 rounded-2xl bg-[#121c40]/80 border border-blue-500/20 flex items-start gap-3 text-xs text-slate-300">
          <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            <strong>Data Privacy by Design:</strong> We ask only for factors that directly calculate atmospheric exposure risk and physical exercise limits. Signed-in profiles are stored server-side for the authenticated account; unsigned demo preferences remain in this browser only.
          </span>
        </div>
      </div>

      <div className="bg-[#0e1633]/85 border border-white/10 rounded-3xl p-5 sm:p-6">
        {user ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Signed in as {user.displayName}</div>
                <div className="text-xs text-slate-400">{user.email}</div>
              </div>
              <button type="button" onClick={() => void logout()} className="px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:text-white">
                Sign out
              </button>
            </div>
            <div className="border-t border-white/10 pt-4">
              <div className="text-xs font-semibold text-slate-300 mb-2">Households</div>
              {households.length > 0 ? (
                <div className="flex flex-wrap gap-2 mb-3">
                  {households.map((household) => (
                    <span key={household.id} className="px-3 py-1.5 rounded-full border border-white/10 text-xs text-slate-300">
                      {household.name} ({household.member_count})
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-500 mb-3">No household created.</div>
              )}
              <form onSubmit={handleCreateHousehold} className="flex flex-col sm:flex-row gap-2">
                <input aria-label="Household name" value={householdName} onChange={(e) => setHouseholdName(e.target.value)} placeholder="Household name" className="flex-1 px-3.5 py-2 rounded-xl border border-white/10 bg-[#121c40] text-sm" />
                <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-xs font-semibold text-white">Create household</button>
              </form>
              {households.length > 0 && (
                <form onSubmit={handleInviteHouseholdMember} className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
                  <select aria-label="Select household" value={selectedHouseholdId} onChange={(e) => setSelectedHouseholdId(e.target.value)} className="px-3 py-2 rounded-xl border border-white/10 bg-[#121c40] text-sm">
                    <option value="">Select household</option>
                    {households.map((household) => (
                      <option key={household.id} value={household.id}>{household.name}</option>
                    ))}
                  </select>
                  <input aria-label="Member email" type="email" value={householdInviteEmail} onChange={(e) => setHouseholdInviteEmail(e.target.value)} placeholder="Member email" className="px-3 py-2 rounded-xl border border-white/10 bg-[#121c40] text-sm" />
                  <button type="submit" className="px-4 py-2 rounded-xl border border-blue-500/30 text-xs font-semibold text-blue-300">Invite member</button>
                </form>
              )}
              {pendingInvitations.length > 0 && (
                <div className="mt-4 space-y-2">
                  {pendingInvitations.map((invitation) => (
                    <div key={invitation.id} className="flex items-center justify-between gap-3 rounded-xl border border-blue-500/20 bg-blue-950/20 px-3 py-2">
                      <span className="text-xs text-slate-300">Invitation to {invitation.household_name}</span>
                      <button type="button" onClick={() => void handleAcceptHouseholdInvitation(invitation.id)} className="text-xs font-semibold text-emerald-300">
                        Accept
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {householdMessage && (
                <p
                  role={householdMessage.type === 'error' ? 'alert' : 'status'}
                  className={`mt-3 text-xs ${householdMessage.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}
                >
                  {householdMessage.text}
                </p>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleAuth} className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <button type="button" onClick={() => setAuthMode('login')} className={authMode === 'login' ? 'text-white' : 'text-slate-500'}>Sign in</button>
              <span className="text-slate-600">/</span>
              <button type="button" onClick={() => setAuthMode('register')} className={authMode === 'register' ? 'text-white' : 'text-slate-500'}>Create account</button>
            </div>
            {authMode === 'register' && (
              <input aria-label="Display name" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="Display name" className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#121c40] text-sm" />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input aria-label="Email" type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="Email" className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#121c40] text-sm" />
              <input aria-label="Password" type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder={authMode === 'register' ? 'Password (12+ characters)' : 'Password'} className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#121c40] text-sm" />
            </div>
            {authError && <div className="text-xs text-rose-300">{authError}</div>}
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-xs font-semibold text-white">
              {authMode === 'register' ? 'Create account' : 'Sign in'}
            </button>
          </form>
        )}
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-blue-950/80 border border-blue-500 text-blue-200 flex items-center gap-3 text-xs font-semibold animate-in slide-in-from-top-2">
          <CheckCircle className="w-5 h-5 text-blue-400 shrink-0" />
          <span>Profile successfully updated! AI recommendations and daily action plans now reflect your latest preferences.</span>
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Commute & Daily Exposure */}
        <div className="bg-[#0e1633]/80 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
            <Bike className="w-5 h-5 text-blue-400" />
            <h2 className="text-base sm:text-lg font-bold text-white font-sans">
              1. Commute & Outdoor Activity Exposure
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="commute-select" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Primary Commute Method
              </label>
              <select
                id="commute-select"
                value={formData.commuteMethod}
                onChange={(e) => setFormData({ ...formData, commuteMethod: e.target.value as CommuteMethod })}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#121c40] text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="walk">Walking (High Roadside Exposure)</option>
                <option value="bicycle">Bicycle / Two-Wheeler (High Physical Exertion)</option>
                <option value="metro_train">Underground Metro / Electric Train (Cleanest Mass Transit)</option>
                <option value="bus">Public Bus (Variable Roadside Infiltration)</option>
                <option value="car_solo">Personal Car Solo (High Emission Footprint)</option>
                <option value="carpool">Carpool / Rideshare (Shared Emissions)</option>
                <option value="remote_work">Remote Work / Telecommute (Zero Commute Exposure)</option>
              </select>
            </div>

            <div>
              <label htmlFor="outdoor-hours-input" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Daily Outdoor Exposure (Hours per day)
              </label>
              <input
                id="outdoor-hours-input"
                type="number"
                step="0.5"
                min="0"
                max="24"
                value={formData.dailyOutdoorTimeHours}
                onChange={(e) => setFormData({ ...formData, dailyOutdoorTimeHours: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#121c40] text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.dailyOutdoorTimeHours && (
                <p className="text-xs text-rose-400 mt-1">{errors.dailyOutdoorTimeHours}</p>
              )}
            </div>

            <div>
              <label htmlFor="activity-level-select" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Typical Outdoor Physical Activity Level
              </label>
              <select
                id="activity-level-select"
                value={formData.outdoorActivityLevel}
                onChange={(e) => setFormData({ ...formData, outdoorActivityLevel: e.target.value as OutdoorActivityLevel })}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#121c40] text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="minimal">Sedentary / Minimal (Casual standing, slow walking)</option>
                <option value="moderate">Moderate Exertion (Brisk walking, commuting)</option>
                <option value="high_intensity">High-Intensity Aerobic (Running, cycling, sports training)</option>
              </select>
            </div>

            <div>
              <label htmlFor="location-label-input" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Home District Label
              </label>
              <input
                id="location-label-input"
                type="text"
                value={formData.locationName}
                onChange={(e) => setFormData({ ...formData, locationName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#121c40] text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.locationName && (
                <p className="text-xs text-rose-400 mt-1">{errors.locationName}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Household Vulnerability Context */}
        <div className="bg-[#0e1633]/80 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
            <HeartHandshake className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white font-sans">
                2. Household Vulnerability Context
              </h2>
              <p className="text-xs text-slate-400">
                Identifies sensitive individuals requiring stricter safety thresholds during winter smog alerts.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex items-start gap-3 p-4 rounded-2xl border border-white/10 bg-[#121c40]/60 hover:bg-[#121c40] cursor-pointer transition">
              <input
                type="checkbox"
                checked={formData.householdContext.hasInfantsOrChildren}
                onChange={(e) => setFormData({
                  ...formData,
                  householdContext: { ...formData.householdContext, hasInfantsOrChildren: e.target.checked }
                })}
                className="mt-1 rounded border-white/20 text-blue-600 focus:ring-blue-500 w-4 h-4"
              />
              <div>
                <span className="text-xs sm:text-sm font-semibold text-white block">Infants or Young Children</span>
                <span className="text-[11px] text-slate-400">Developing lungs have narrow airways and higher air-intake.</span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-2xl border border-white/10 bg-[#121c40]/60 hover:bg-[#121c40] cursor-pointer transition">
              <input
                type="checkbox"
                checked={formData.householdContext.hasElderlyMembers}
                onChange={(e) => setFormData({
                  ...formData,
                  householdContext: { ...formData.householdContext, hasElderlyMembers: e.target.checked }
                })}
                className="mt-1 rounded border-white/20 text-blue-600 focus:ring-blue-500 w-4 h-4"
              />
              <div>
                <span className="text-xs sm:text-sm font-semibold text-white block">Elderly Family Members (65+)</span>
                <span className="text-[11px] text-slate-400">Higher susceptibility to particulate-induced strain.</span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-2xl border border-white/10 bg-[#121c40]/60 hover:bg-[#121c40] cursor-pointer transition">
              <input
                type="checkbox"
                checked={formData.householdContext.hasRespiratoryCondition}
                onChange={(e) => setFormData({
                  ...formData,
                  householdContext: { ...formData.householdContext, hasRespiratoryCondition: e.target.checked }
                })}
                className="mt-1 rounded border-white/20 text-blue-600 focus:ring-blue-500 w-4 h-4"
              />
              <div>
                <span className="text-xs sm:text-sm font-semibold text-white block">Asthma, COPD, or Bronchitis</span>
                <span className="text-[11px] text-slate-400">Triggers stricter purification warnings and outdoor masking alerts.</span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-2xl border border-white/10 bg-[#121c40]/60 hover:bg-[#121c40] cursor-pointer transition">
              <input
                type="checkbox"
                checked={formData.householdContext.petsGoOutdoors}
                onChange={(e) => setFormData({
                  ...formData,
                  householdContext: { ...formData.householdContext, petsGoOutdoors: e.target.checked }
                })}
                className="mt-1 rounded border-white/20 text-blue-600 focus:ring-blue-500 w-4 h-4"
              />
              <div>
                <span className="text-xs sm:text-sm font-semibold text-white block">Outdoor Pets (Dogs/Cats)</span>
                <span className="text-[11px] text-slate-400">Pets track settled toxic street soot into living spaces.</span>
              </div>
            </label>
          </div>
        </div>

        {/* Section 3: Equipment Preferences */}
        <div className="bg-[#0e1633]/80 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
            <Home className="w-5 h-5 text-blue-400" />
            <h2 className="text-base sm:text-lg font-bold text-white font-sans">
              3. Equipment & Lifestyle Preferences
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="mask-preference-select" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Outdoor Mask Wearing Preference
              </label>
              <select
                id="mask-preference-select"
                value={formData.personalPreferences.maskPreference}
                onChange={(e) => setFormData({
                  ...formData,
                  personalPreferences: {
                    ...formData.personalPreferences,
                    maskPreference: e.target.value as UserProfile['personalPreferences']['maskPreference'],
                  }
                })}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-white/10 bg-[#121c40] text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="willing_to_wear">Willing to wear N95/FFP2 whenever advised</option>
                <option value="only_severe">Only during Very Unhealthy / Hazardous episodes</option>
                <option value="unwilling">Prefer not to wear masks (emphasize indoor shielding)</option>
              </select>
            </div>

            <div className="flex flex-col justify-center space-y-3 pt-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.personalPreferences.hasHomeAirPurifier}
                  onChange={(e) => setFormData({
                    ...formData,
                    personalPreferences: { ...formData.personalPreferences, hasHomeAirPurifier: e.target.checked }
                  })}
                  className="rounded border-white/20 text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span className="text-xs font-semibold text-slate-200">
                  Have Mechanical HEPA Purifier in Home
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.personalPreferences.canWorkFromHome}
                  onChange={(e) => setFormData({
                    ...formData,
                    personalPreferences: { ...formData.personalPreferences, canWorkFromHome: e.target.checked }
                  })}
                  className="rounded border-white/20 text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span className="text-xs font-semibold text-slate-200">
                  Can Work From Home During Smog Spikes
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Section 4: Privacy & Settings */}
        <div className="bg-[#0e1633]/80 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
            <SlidersHorizontal className="w-5 h-5 text-blue-400" />
            <h2 className="text-base sm:text-lg font-bold text-white font-sans">
              4. Data Ledger & Privacy Controls
            </h2>
          </div>

          <div className="p-4 rounded-2xl bg-[#121c40]/70 border border-white/10 space-y-3">
            <span className="text-xs font-semibold text-white block">
              Client-Side Telemetry Storage
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              All profile preferences, completed actions, and community logs reside strictly in your device local storage. You can backup or remove your history anytime.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(formData, null, 2));
                  const dl = document.createElement('a');
                  dl.setAttribute('href', dataStr);
                  dl.setAttribute('download', 'airindx_profile.json');
                  dl.click();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:bg-white/5 transition"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                Export Profile JSON
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-800 text-xs font-semibold text-rose-400 hover:bg-rose-950/40 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear All Data
              </button>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm transition shadow-md shadow-blue-500/30"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}
