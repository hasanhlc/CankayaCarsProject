import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI, userAPI, getToken } from '../services/api';
import wsService from '../services/wsService';
import { Language } from '../constants/i18n';

interface UserProfile {
  id: number;
  name: string;
  role: string;
  is_driver_online: boolean;
  latitude: number | null;
  longitude: number | null;
}

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: UserProfile | null;
  language: Language;
  login: (name: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setLanguage: (lang: Language) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LANGUAGE_KEY = 'app_language';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [language, setLanguageState] = useState<Language>('tr');

  useEffect(() => {
    checkAuth();
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
      if (savedLang === 'en' || savedLang === 'tr') {
        setLanguageState(savedLang);
      }
    } catch {}
  };

  const setLanguage = async (lang: Language) => {
    setLanguageState(lang);
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  };

  const checkAuth = async () => {
    try {
      const isAuth = await authAPI.isAuthenticated();
      if (isAuth) {
        const profile = await userAPI.getProfile();
        setUser(profile);
        setIsAuthenticated(true);
        // Uygulama açılışında token varsa WS'e bağlan
        const token = await getToken();
        if (token) wsService.connect(token);
      }
    } catch {
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (name: string, password: string) => {
    await authAPI.login(name, password);
    const profile = await userAPI.getProfile();
    setUser(profile);
    setIsAuthenticated(true);
    // WS bağlantısını başlat
    const token = await getToken();
    if (token) wsService.connect(token);
  };

  const register = async (name: string, email: string, password: string) => {
    await authAPI.register(name, email, password);
    const profile = await userAPI.getProfile();
    setUser(profile);
    setIsAuthenticated(true);
    // WS bağlantısını başlat
    const token = await getToken();
    if (token) wsService.connect(token);
  };

  const logout = async () => {
    await authAPI.logout();
    wsService.disconnect(); // WS bağlantısını kapat
    setUser(null);
    setIsAuthenticated(false);
  };

  const refreshUser = async () => {
    try {
      const profile = await userAPI.getProfile();
      setUser(profile);
    } catch {}
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        user,
        language,
        login,
        register,
        logout,
        refreshUser,
        setLanguage,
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
