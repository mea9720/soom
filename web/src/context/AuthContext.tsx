"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

interface User {
  id: string;
  name: string;
  phone: string;
  role: string;
  balance: number;
  bidInsurance: number | null;
  isAdmin: boolean;
  isShowroom: boolean;
  avatar: string | null;
  coverImage: string | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  register: (phone: string, name: string, password: string) => Promise<void>;
  logout: () => void;
  isGuest: boolean;
  setGuestMode: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_URL = "http://localhost:3000";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Configure axios defaults
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common["Authorization"];
    }
  }, [token]);

  // Load auth state from localStorage safely after client-side mount
  useEffect(() => {
    const loadStorage = () => {
      try {
        const storedToken = localStorage.getItem("userToken");
        const storedUser = localStorage.getItem("userData");
        const storedGuest = localStorage.getItem("isGuest");

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        } else if (storedGuest === "true") {
          setIsGuest(true);
        }
      } catch (err) {
        console.error("Failed to load local storage auth state", err);
      } finally {
        setLoading(false);
      }
    };
    loadStorage();
  }, []);

  const login = async (phone: string, password: string) => {
    try {
      const res = await axios.post(`${API_URL}/auth/login`, { phone, password });
      const { access_token, user: userData } = res.data;

      localStorage.setItem("userToken", access_token);
      localStorage.setItem("userData", JSON.stringify(userData));
      localStorage.removeItem("isGuest");

      setToken(access_token);
      setUser(userData);
      setIsGuest(false);
    } catch (err: any) {
      throw err;
    }
  };

  const register = async (phone: string, name: string, password: string) => {
    try {
      const res = await axios.post(`${API_URL}/auth/register`, { phone, name, password });
      const { access_token, user: userData } = res.data;

      localStorage.setItem("userToken", access_token);
      localStorage.setItem("userData", JSON.stringify(userData));
      localStorage.removeItem("isGuest");

      setToken(access_token);
      setUser(userData);
      setIsGuest(false);
    } catch (err: any) {
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem("userToken");
    localStorage.removeItem("userData");
    localStorage.removeItem("isGuest");
    setToken(null);
    setUser(null);
    setIsGuest(false);
  };

  const setGuestMode = () => {
    localStorage.setItem("isGuest", "true");
    localStorage.removeItem("userToken");
    localStorage.removeItem("userData");
    setIsGuest(true);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isGuest,
        setGuestMode,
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
