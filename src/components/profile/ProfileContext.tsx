'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile } from '@/lib/types';
import { DEFAULT_USER_PROFILE } from '@/lib/mock-data';

interface ProfileContextType {
  profile: UserProfile;
  updateProfile: (updated: Partial<UserProfile>) => void;
  resetProfile: () => void;
  isLoaded: boolean;
  user: { id: number; email: string; displayName: string } | null;
  register: (email: string, password: string, displayName: string) => Promise<{ ok: boolean; error?: string }>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

const STORAGE_KEY = 'urban_aqi_assistant_profile_v1';

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [isLoaded, setIsLoaded] = useState(false);
  const [user, setUser] = useState<ProfileContextType['user']>(null);

  useEffect(() => {
    void (async () => {
      try {
        const me = await fetch('/api/auth/me');
        if (me.ok) {
          const data = await me.json();
          if (data.user) {
            setUser(data.user);
            const profileResponse = await fetch('/api/profile');
            if (profileResponse.ok) {
              const profileData = await profileResponse.json();
              setProfile(profileData.profile);
            }
          } else {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) setProfile({ ...DEFAULT_USER_PROFILE, ...JSON.parse(stored) });
          }
        }
      } catch {
        // Preserve local demo profile when authentication backend is unavailable.
      } finally {
        setIsLoaded(true);
      }
    })();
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
      if (user) {
        void fetch('/api/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
        });
      } else {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Silently catch quota exceptions
        }
      }
      return next;
    });
  };

  const resetProfile = () => {
    setProfile(DEFAULT_USER_PROFILE);
    if (user) {
      void fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(DEFAULT_USER_PROFILE),
      });
    } else {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  };

  const register = async (email: string, password: string, displayName: string) => {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName }),
    });
    const data = await response.json();
    if (!response.ok) return { ok: false, error: data.error || 'Registration failed' };
    setUser(data.user);
    return { ok: true };
  };

  const login = async (email: string, password: string) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    if (!response.ok) return { ok: false, error: data.error || 'Login failed' };
    setUser(data.user);
    const profileResponse = await fetch('/api/profile');
    if (profileResponse.ok) setProfile((await profileResponse.json()).profile);
    return { ok: true };
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, resetProfile, isLoaded, user, register, login, logout }}>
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
