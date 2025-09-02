'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { logError } from '@/utils/logger';
import { uploadMedia } from '@/utils/fileUpload';
import { MediaSchema } from '@/types';

// Define User type based on Supabase users table
export interface CurrentUser {
  id: string;
  email: string;
  country?: string;
  title?: string;
  banner?: Record<string, any>; // Will follow MediaSchema { type, url }
  fonts?: Record<string, any>;
  colors?: Record<string, any>;
  about?: string;
  otp?: string;
  loyalists?: string[];
  offers?: string[];
  ispremium?: boolean;
  createdat?: string;
  updatedat?: string;
  hero?: Record<string, any>;
  footer?: Record<string, any>;
}

interface UserContextType {
  user: CurrentUser | null;
  login: (user: CurrentUser) => void;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<CurrentUser>) => Promise<void>;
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
      logError(error, { context: 'UserContext', action: 'load_user_from_storage' });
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
      logError(error, { context: 'UserContext', action: 'logout' });
      throw error;
    }
  };

  /** Update user in DB and state */
  const updateUser = async (updates: Partial<CurrentUser>) => {
    try {
      if (!user) throw new Error('No user logged in');

      const updatedFields: Partial<CurrentUser> = { ...updates };

      // Handle banner upload if file provided
      if (updates.banner instanceof File) {
        const bannerUrl = await uploadMedia(updates.banner);
        const bannerMedia = MediaSchema.parse({ type: 'image', url: bannerUrl });
        updatedFields.banner = bannerMedia;
      } else if (
        typeof updates.banner === 'object' &&
        updates.banner?.file instanceof File
      ) {
        // If banner is an object containing a file
        const bannerUrl = await uploadMedia(updates.banner.file);
        const bannerMedia = MediaSchema.parse({ type: 'image', url: bannerUrl });
        updatedFields.banner = bannerMedia;
      }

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

  return (
    <UserContext.Provider value={{ user, login, logout, updateUser }}>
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
