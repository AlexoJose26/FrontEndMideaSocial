"use client";

import { create } from "zustand";

export type AuthUser = {
  id: string;
  nome: string;
  email?: string | null;
  username?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
  bio?: string | null;
};

type AuthState = {
  user: AuthUser | null;
  token: string | null;

  setUser: (user: AuthUser | null) => void;
  setToken: (token: string | null) => void;

  setAuth: (user: AuthUser | null, token?: string | null) => void;

  clearAuth: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,

  setUser: (user) => {
    set({ user });
  },

  setToken: (token) => {
    set({ token });
  },

  setAuth: (user, token = null) => {
    set({
      user,
      token,
    });
  },

  clearAuth: () => {
    set({
      user: null,
      token: null,
    });
  },
}));
