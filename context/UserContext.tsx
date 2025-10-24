'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { logError } from '@/utils/logError';

type JsonObject = Record<string, unknown>;

// Define User type based on Supabase users table
export interface CurrentUser {
  id: string;
  email: string;
  country?: string;
  title?: string;
  banner?: JsonObject; // Will follow MediaSchema { type, url }
  fonts?: JsonObject;
  colors?: JsonObject;
  about?: string;
  otp?: string;
  loyalists?: string[];
  offers?: string[];
  ispremium?: boolean;
  createdat?: string;
  updatedat?: string;
  hero?: JsonObject;
  footer?: JsonObject;
  interactions?: {
    recentCategory?: string | null;
    recentPrice?: number | null;
    recentLocation?: string | null;
    recentTags?: string[];
  };
  offerdisplay?: string;
  offerhover?: string;
  sub?: string;
  subbed?: boolean;
  visits?: number;
         sub_type?: string;
  sub_expiry?: string;
  payment_status?:  string;
  payment_ref?: string;
}

interface UserContextType {
  user: CurrentUser | null;
  login: (user: CurrentUser) => void;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<CurrentUser>) => Promise<void>;
  getUserInteraction: (updates: Partial<CurrentUser['interactions']>) => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);

  /** Load user from localStorage on mount */
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('skmkt_user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      logError(error, { context: 'UserContext', action: 'load_user_from_storage' })
    }
  }, []);

  /** Persist user to localStorage */
  useEffect(() => {
    if (user) {
      localStorage.setItem('skmkt_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('skmkt_user');
    }
  }, [user]);

  /** Set logged-in user */
  const login = (newUser: CurrentUser) => setUser(newUser);

  /** Logout user */
  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
    } catch (error) {
      logError(error, {context: 'UserContext', action: 'logout'})
      throw error;
    }
  };

  /** Update user in DB and state */
  const updateUser = async (updates: Partial<CurrentUser>) => {
    try {
      if (!user) throw new Error('No user logged in');

      const updatedFields: Partial<CurrentUser> = { ...updates };

      // Update in Supabase
      const { data, error } = await supabase
        .from('users')
        .update({ ...updatedFields, updatedat: new Date().toISOString() })
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;

      if (data) {
        // Merge with local user state
        setUser((prev) => (prev ? { ...prev, ...data } : data));
      }
    } catch (error) {
      logError(error, { context: 'UserContext', action: 'update_user', updates });
      throw error;
    }
  };

const getUserInteraction = async (updates: Partial<CurrentUser['interactions']>) => {
  try {
    if (!user) throw new Error('No user logged in');

    // Merge new interactions with existing ones
    const currentInteractions = user.interactions || {
      recentCategory: null,
      recentPrice: null,
      recentLocation: null,
      recentTags: [],
    };

    const newInteractions = {
      recentCategory: updates?.recentCategory !== undefined ? updates.recentCategory : currentInteractions.recentCategory,
      recentPrice: updates?.recentPrice !== undefined ? updates.recentPrice : currentInteractions.recentPrice,
      recentLocation: updates?.recentLocation !== undefined ? updates.recentLocation : currentInteractions.recentLocation,
      recentTags: updates?.recentTags !== undefined ? updates.recentTags : currentInteractions.recentTags,
    };

    // Update users table (interactions column)
    const { error: userError } = await supabase
      .from('users')
      .update({ interactions: newInteractions, updatedat: new Date().toISOString() })
      .eq('id', user.id);

    if (userError) throw userError;

    // Update or insert into user_insights table
    const { error: insightsError } = await supabase
      .from('user_insights')
      .upsert({
        user_id: user.id,
        recent_category: newInteractions.recentCategory,
        recent_price: newInteractions.recentPrice,
        recent_location: newInteractions.recentLocation,
        recent_tags: newInteractions.recentTags,
      }, { onConflict: 'user_id' });

    if (insightsError) throw insightsError;

    // Update local state
    setUser((prev) => (prev ? { ...prev, interactions: newInteractions } : prev));
  } catch (error) {
    logError(error, { context: 'UserContext', action: 'get_user_interaction', updates });
    throw error;
  }
};

  return (
    <UserContext.Provider value={{ user, login, logout, updateUser, getUserInteraction }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
