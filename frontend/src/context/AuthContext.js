import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { loginUser, registerPassenger } from "../services/authService";

const AuthContext = createContext(null);
const AUTH_STORAGE_KEY = "transport-tracker-auth";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    async function restoreSession() {
      try {
        const savedSession = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
        if (!savedSession) {
          return;
        }

        const parsedSession = JSON.parse(savedSession);
        if (parsedSession?.token && parsedSession?.user) {
          setToken(parsedSession.token);
          setUser(parsedSession.user);
        }
      } catch (error) {
        await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      } finally {
        setAuthReady(true);
      }
    }

    restoreSession();
  }, []);

  const login = async (email, password) => {
    const response = await loginUser(email, password);
    const sessionUser = {
      userId: response.userId,
      name: response.name,
      role: response.role,
      email: email.trim().toLowerCase()
    };

    setToken(response.token);
    setUser(sessionUser);
    await AsyncStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: response.token,
        user: sessionUser
      })
    );
  };

  const register = async (name, email, password) => {
    await registerPassenger(name, email, password);
  };

  const logout = async () => {
    setToken("");
    setUser(null);
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, token, authReady, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
