'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '@/lib/api-client';

interface User {
  id: number;
  name: string;
  country_code: string;
  phone: string;
  full_phone: string;
  image: string;
  lang: string;
  is_notify: boolean;
  is_completed: boolean;
  rate_avg: number;
  rate_count: number;
  can_order: boolean;
  commercial_number?: string;
  city?: {
    id: number;
    name: string;
  };
  store_image?: string;
  store_email?: string;
  store_name?: string;
  lat?: string;
  lng?: string;
  map_desc?: string;
  parent_id?: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (userData: User, token: string) => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!token && !!user;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const storedToken = localStorage.getItem('provider_token') || localStorage.getItem('token');
      const storedUser = localStorage.getItem('provider_user');

      if (storedToken && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setToken(storedToken);
        setUser(parsedUser);
      }
    } catch {
      localStorage.removeItem('provider_token');
      localStorage.removeItem('token');
      localStorage.removeItem('provider_user');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (userData: User, authToken: string) => {
    setUser(userData);
    setToken(authToken);

    if (typeof window !== 'undefined') {
      localStorage.setItem('provider_token', authToken);
      localStorage.setItem('token', authToken);
      localStorage.setItem('provider_user', JSON.stringify(userData));
      // Set cookie so middleware can read the token
      document.cookie = `token=${authToken}; path=/; max-age=${60 * 60 * 24 * 7}`;
    }
  };

  const logout = () => {
    // Clear local state and storage
    setUser(null);
    setToken(null);

    if (typeof window !== 'undefined') {
      localStorage.removeItem('provider_token');
      localStorage.removeItem('token');
      localStorage.removeItem('provider_user');
      // Clear cookie
      document.cookie = 'token=; path=/; max-age=0';
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);

      if (typeof window !== 'undefined') {
        localStorage.setItem('provider_user', JSON.stringify(updatedUser));
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isLoading,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
