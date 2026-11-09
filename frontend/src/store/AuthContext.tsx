"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  LoginPayload,
  RegisterPayload,
  CreateLearnerProfilePayload,
} from "@/types/auth";
import { authService } from "@/features/auth/services/authService";
import { STORAGE_KEYS } from "@/constants/storage";

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  activeRole: "student" | "parent" | "educator" | "institution";
  setActiveRole: (role: "student" | "parent" | "educator" | "institution") => void;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  createLearnerProfile: (payload: CreateLearnerProfilePayload) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeRole, setActiveRoleState] = useState<"student" | "parent" | "educator" | "institution">("student");

  useEffect(() => {
    const session = authService.getStoredSession();
    if (session.token && session.user) {
      setUser(session.user);
      setToken(session.token);
    }
    const savedRole = localStorage.getItem(STORAGE_KEYS.ACTIVE_ROLE) as
      | "student"
      | "parent"
      | "educator"
      | "institution";
    if (savedRole) {
      setActiveRoleState(savedRole);
    }
    setIsLoading(false);
  }, []);

  const setActiveRole = (role: "student" | "parent" | "educator" | "institution") => {
    setActiveRoleState(role);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_ROLE, role);
    }
  };

  const login = async (payload: LoginPayload): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await authService.login(payload);
      setUser(res.user);
      setToken(res.access_token);
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterPayload): Promise<User> => {
    setIsLoading(true);
    try {
      const newUser = await authService.register(payload);
      // Automatically attempt login right after registration
      try {
        const loginRes = await authService.login({
          email: payload.email,
          password: payload.password,
        });
        setUser(loginRes.user);
        setToken(loginRes.access_token);
        return loginRes.user;
      } catch {
        // In case login requires extra step, return registered user
        setUser(newUser);
        return newUser;
      }
    } finally {
      setIsLoading(false);
    }
  };

  const createLearnerProfile = async (payload: CreateLearnerProfilePayload) => {
    if (!user?.id) throw new Error("User must be authenticated to create a profile");
    setIsLoading(true);
    try {
      const profile = await authService.createLearnerProfile(user.id, payload);
      setUser((prev) => (prev ? { ...prev, learner_profile: profile } : prev));
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    if (user?.id) {
      try {
        const updated = await authService.getUser(user.id);
        setUser(updated);
      } catch {
        // silent fallback
      }
    }
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isLoading,
        activeRole,
        setActiveRole,
        login,
        register,
        createLearnerProfile,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
