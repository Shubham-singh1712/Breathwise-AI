'use client';

import React, { useState } from 'react';
import { useProfile } from './ProfileContext';
import { UserProfileSchema } from '@/lib/schemas';
import { CommuteMethod, OutdoorActivityLevel, UserProfile } from '@/lib/types';
import { 
  UserCheck, 
  ShieldCheck, 
  Info, 
  CheckCircle, 
  RotateCcw, 
  Save, 
  HeartHandshake, 
  Bike, 
  Activity, 
  Home, 
  SlidersHorizontal 
} from 'lucide-react';

export function ProfileSection() {
  const { profile, updateProfile, resetProfile } = useProfile();
  const [formData, setFormData] = useState<UserProfile>(profile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSaveSuccess(false);

    const validation = UserProfileSchema.safeParse(formData);
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.errors.forEach((err) => {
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

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                My Air Quality & Lifestyle Profile
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Tailor pollution exposure warnings and low-emission routines to your specific household and commute.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </button>
          </div>
        </div>

        {/* Minimalist Data Privacy Disclosure Notice */}
        <div className="mt-4 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/60 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
          <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            <strong>Data Privacy by Design:</strong> We ask only for factors that directly calculate atmospheric exposure risk and physical exercise limits. All parameters remain in your browser storage and are never sold or used for ad targeting.
          </span>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2 text-sm font-semibold animate-in slide-in-from-top-2">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Profile successfully updated! AI recommendations and daily action plans now reflect your latest preferences.</span>
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Commute & Daily Exposure */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <Bike className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              1. Commute & Outdoor Activity Exposure
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="commute-select" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Primary Commute Method
              </label>
              <select
                id="commute-select"
                value={formData.commuteMethod}
                onChange={(e) => setFormData({ ...formData, commuteMethod: e.target.value as CommuteMethod })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="walk">Walking (High Roadside Exposure)</option>
                <option value="bicycle">Bicycle / Two-Wheeler (High Physical Exertion)</option>
                <option value="metro_train">Underground Metro / Electric Train (Cleanest Mass Transit)</option>
                <option value="bus">Public Bus (Variable Roadside Infiltration)</option>
                <option value="car_solo">Personal Car Solo (High Emission Footprint)</option>
                <option value="carpool">Carpool / Rideshare (Shared Emissions)</option>
                <option value="remote_work">Remote Work / Telecommute (Zero Commute Exposure)</option>
              </select>
              <p className="text-[11px] text-zinc-500 mt-1">
                Used to suggest lower-emission alternatives and protective cabin filtration settings.
              </p>
            </div>

            <div>
              <label htmlFor="outdoor-hours-input" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {errors.dailyOutdoorTimeHours && (
                <p className="text-xs text-rose-500 mt-1">{errors.dailyOutdoorTimeHours}</p>
              )}
              <p className="text-[11px] text-zinc-500 mt-1">
                Calculates cumulative particulate inhalation dosage across daily routines.
              </p>
            </div>

            <div>
              <label htmlFor="activity-level-select" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Typical Outdoor Physical Activity Level
              </label>
              <select
                id="activity-level-select"
                value={formData.outdoorActivityLevel}
                onChange={(e) => setFormData({ ...formData, outdoorActivityLevel: e.target.value as OutdoorActivityLevel })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="minimal">Sedentary / Minimal (Casual standing, slow walking)</option>
                <option value="moderate">Moderate Exertion (Brisk walking, commuting)</option>
                <option value="high_intensity">High-Intensity Aerobic (Running, cycling, sports training)</option>
              </select>
              <p className="text-[11px] text-zinc-500 mt-1">
                Higher exertion dramatically increases tidal lung volume and soot penetration.
              </p>
            </div>

            <div>
              <label htmlFor="location-label-input" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Home District Label
              </label>
              <input
                id="location-label-input"
                type="text"
                value={formData.locationName}
                onChange={(e) => setFormData({ ...formData, locationName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {errors.locationName && (
                <p className="text-xs text-rose-500 mt-1">{errors.locationName}</p>
              )}
            </div>

            <div>
              <label htmlFor="aqi-scale-select" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Default AQI Standard Scale
              </label>
              <select
                id="aqi-scale-select"
                value={formData.preferredAqiScale || 'in_cpcb'}
                onChange={(e) => setFormData({ ...formData, preferredAqiScale: e.target.value as any })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="in_cpcb">🇮🇳 Indian CPCB NAQI (Good, Satisfactory, Moderate, Poor, Very Poor, Severe)</option>
                <option value="us_epa">🇺🇸 US EPA AQI (Good, Moderate, USG, Unhealthy, Very Unhealthy, Hazardous)</option>
                <option value="eu_eaqi">🇪🇺 European Air Quality Index (Very Good to Extremely Poor)</option>
              </select>
              <p className="text-[11px] text-zinc-500 mt-1">
                Selects default index calculation methodology and category alert thresholds.
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Household Vulnerability Context */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <HeartHandshake className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                2. Household Vulnerability Context
              </h2>
              <p className="text-xs text-zinc-500">
                Identifies sensitive individuals requiring stricter safety thresholds during winter smog alerts.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition">
              <input
                type="checkbox"
                checked={formData.householdContext.hasInfantsOrChildren}
                onChange={(e) => setFormData({
                  ...formData,
                  householdContext: { ...formData.householdContext, hasInfantsOrChildren: e.target.checked }
                })}
                className="mt-1 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 block">Infants or Young Children</span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Developing lungs have narrow airways and higher air-intake per body weight.</span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition">
              <input
                type="checkbox"
                checked={formData.householdContext.hasElderlyMembers}
                onChange={(e) => setFormData({
                  ...formData,
                  householdContext: { ...formData.householdContext, hasElderlyMembers: e.target.checked }
                })}
                className="mt-1 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 block">Elderly Family Members (65+)</span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Higher susceptibility to particulate-induced ischemic heart and circulatory strain.</span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition">
              <input
                type="checkbox"
                checked={formData.householdContext.hasRespiratoryCondition}
                onChange={(e) => setFormData({
                  ...formData,
                  householdContext: { ...formData.householdContext, hasRespiratoryCondition: e.target.checked }
                })}
                className="mt-1 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 block">Asthma, COPD, or Bronchitis</span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Triggers stricter indoor purification warnings and immediate outdoor masking alerts.</span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition">
              <input
                type="checkbox"
                checked={formData.householdContext.petsGoOutdoors}
                onChange={(e) => setFormData({
                  ...formData,
                  householdContext: { ...formData.householdContext, petsGoOutdoors: e.target.checked }
                })}
                className="mt-1 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 block">Outdoor Pets (Dogs/Cats)</span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Pets track settled toxic street soot and dust into rugs and furniture.</span>
              </div>
            </label>
          </div>
        </div>

        {/* Section 3: Personal Preferences & Home Setup */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <Home className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                3. Equipment & Lifestyle Preferences
              </h2>
              <p className="text-xs text-zinc-500">
                Ensures recommendations utilize tools you actually possess.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="mask-preference-select" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Outdoor Mask Wearing Preference
              </label>
              <select
                id="mask-preference-select"
                value={formData.personalPreferences.maskPreference}
                onChange={(e) => setFormData({
                  ...formData,
                  personalPreferences: { ...formData.personalPreferences, maskPreference: e.target.value as any }
                })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                  className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Have Mechanical Air Purifier in Home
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
                  className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Can Work From Home During Smog Spikes
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.personalPreferences.hasIndoorPlants}
                  onChange={(e) => setFormData({
                    ...formData,
                    personalPreferences: { ...formData.personalPreferences, hasIndoorPlants: e.target.checked }
                  })}
                  className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Have Houseplants (Include scientific care advice)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}

