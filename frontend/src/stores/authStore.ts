import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/lib/api";

interface AuthState {
  token: string | null;
  email: string | null;
  name: string | null;
  picture: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  setAuth: (email: string, token: string, name?: string | null, picture?: string | null) => void;
  logout: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      email: null,
      name: null,
      picture: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const res = await api.post("/auth/login", { email, password });
          const userEmail = res.data.user?.email || email;
          set({
            token: res.data.access_token,
            email: userEmail,
            name: userEmail.split("@")[0],
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (err: unknown) {
          const error = err as { response?: { data?: { detail?: string } } };
          const message =
            error.response?.data?.detail || "Login failed. Please try again.";
          set({ isLoading: false, error: message });
          throw err;
        }
      },

      register: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          await api.post("/auth/register", { email, password });
          const res = await api.post("/auth/login", { email, password });
          const userEmail = res.data.user?.email || email;
          set({
            token: res.data.access_token,
            email: userEmail,
            name: userEmail.split("@")[0],
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (err: unknown) {
          const error = err as { response?: { data?: { detail?: string } } };
          const message =
            error.response?.data?.detail || "Registration failed. Please try again.";
          set({ isLoading: false, error: message });
          throw err;
        }
      },

      setAuth: (email: string, token: string, name?: string | null, picture?: string | null) => {
        set({
          email,
          token,
          name: name || email.split("@")[0],
          picture: picture || null,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
      },

      logout: () => {
        set({ token: null, email: null, name: null, picture: null, isAuthenticated: false, error: null });
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        token: state.token,
        email: state.email,
        name: state.name,
        picture: state.picture,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
