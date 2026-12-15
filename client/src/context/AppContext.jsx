import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

import api from "../services/api";

const AppContext = createContext(null);

function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem(
      "carebridge-theme"
    );

    if (
      savedTheme === "light" ||
      savedTheme === "dark"
    ) {
      return savedTheme;
    }
  } catch {
    // Continue without browser storage.
  }

  return window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches
    ? "dark"
    : "light";
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(
    getInitialTheme
  );

  const [loading, setLoading] = useState(false);

  const user = useSyncExternalStore(
    api.auth.subscribe,
    api.auth.getSnapshot
  );

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      theme
    );

    try {
      localStorage.setItem(
        "carebridge-theme",
        theme
      );
    } catch {
      // Theme works without persistent storage.
    }
  }, [theme]);

  function toggleTheme() {
    setTheme((previous) =>
      previous === "light" ? "dark" : "light"
    );
  }

  async function login(credentials) {
    setLoading(true);

    try {
      return await api.auth.login(credentials);
    } finally {
      setLoading(false);
    }
  }

  async function register(formData) {
    setLoading(true);

    try {
      return await api.auth.register(formData);
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    setLoading(true);

    try {
      await api.auth.logout();
    } finally {
      setLoading(false);
    }
  }

  const value = {
    theme,
    toggleTheme,

    user,
    loading,

    isAuthenticated: Boolean(user),

    isAdmin: user?.role === "admin",

    isCaretaker: user?.role === "caretaker",

    isBooker: user?.role === "booker",

    isVerifiedCaretaker:
      user?.role === "caretaker" &&
      user?.verificationStatus === "verified",

    login,
    register,
    logout,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error(
      "useApp must be used inside AppProvider."
    );
  }

  return context;
}