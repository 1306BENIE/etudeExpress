import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { authService } from "../services/authService";
import { AUTH_TOKEN_KEY, setUnauthorizedHandler } from "../config/api";
import { User, RegisterData } from "../types/auth";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth doit être utilisé à l'intérieur d'un AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
  }, []);

  // Session expirée ou jeton révoqué : l'API renvoie 401, on se déconnecte proprement.
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      if (!localStorage.getItem(AUTH_TOKEN_KEY)) {
        setIsLoading(false);
        return;
      }
      try {
        setUser(await authService.getCurrentUser());
      } catch {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      } finally {
        setIsLoading(false);
      }
    };
    void restoreSession();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user: loggedUser, token } = await authService.login(email, password);
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setUser(loggedUser);
  }, []);

  const register = useCallback(async (userData: RegisterData) => {
    const { user: newUser, token } = await authService.register(userData);
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setUser(newUser);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, isAuthenticated: user !== null, login, register, logout }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
