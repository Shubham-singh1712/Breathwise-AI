'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile } from '@/lib/types';
import { DEFAULT_USER_PROFILE } from '@/lib/mock-data';

interface ProfileContextType {
  profile: UserProfile;
  updateProfile: (updated: Partial<UserProfile>) => void;
  resetProfile: () => void;
  isLoaded: boolean;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

const STORAGE_KEY = 'urban_aqi_assistant_profile_v1';

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setProfile((prev) => ({
          ...prev,
          ...parsed,
          householdContext: { ...prev.householdContext, ...(parsed.householdContext || {}) },
          personalPreferences: { ...prev.personalPreferences, ...(parsed.personalPreferences || {}) },
        }));
      }
    } catch {
      // LocalStorage unavailable or invalid JSON
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const updateProfile = (updated: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next: UserProfile = {
        ...prev,
        ...updated,
        householdContext: {
          ...prev.householdContext,
          ...(updated.householdContext || {}),
        },
        personalPreferences: {
          ...prev.personalPreferences,
          ...(updated.personalPreferences || {}),
        },
        lastUpdated: new Date().toISOString(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Silently catch quota exceptions
      }
      return next;
    });
  };

  const resetProfile = () => {
    setProfile(DEFAULT_USER_PROFILE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, resetProfile, isLoaded }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
}

