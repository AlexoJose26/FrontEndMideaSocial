"use client";

const TOKEN_KEY = "token";
const AUTHENTICATED_KEY = "isAuthenticated";

export interface UsuarioAPI {
  id: string;
  nome: string;
  email: string;
  username?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
  bio?: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  user?: UsuarioAPI | null;
  token?: string;
  expiresAt?: string | Date | null;
}

export interface LoginResponse extends ApiResponse {
  token?: string;
  expiresAt?: string | Date;
  user?: UsuarioAPI | null;
}

export interface RegisterResponse extends ApiResponse {
  user?: UsuarioAPI | null;
}

export interface SessionResponse extends ApiResponse {
  user?: UsuarioAPI | null;
}

/**
 * Obtém o token guardado localmente.
 *
 * A autenticação principal continua sendo feita
 * pelo cookie httpOnly "authToken".
 */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Guarda a sessão localmente para compatibilidade
 * com partes antigas da aplicação.
 */
export function saveAuthSession(token: string): void {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(AUTHENTICATED_KEY, "true");
}


export function clearAuthSession(): void {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(AUTHENTICATED_KEY);
}


export function isAuthenticated(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    localStorage.getItem(AUTHENTICATED_KEY) === "true" &&
    Boolean(localStorage.getItem(TOKEN_KEY))
  );
}


async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAuthToken();

  const headers = new Headers(options.headers);


  if (
    options.body !== undefined &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }


  if (token && !headers.has("Authorization")) {
    headers.set(
      "Authorization",
      `Bearer ${token}`,
    );
  }

  let response: Response;

  try {
    response = await fetch(url, {
      ...options,
      headers,


      credentials: "include",


      cache: "no-store",
    });
  } catch (error) {
    console.error(
      "[API] Erro de rede:",
      error,
    );

    throw new Error(
      "Não foi possível comunicar com o servidor. Verifique a sua ligação.",
    );
  }

  let body: any = null;

  const contentType =
    response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      body = await response.json();
    } catch {
      body = null;
    }
  } else {
    try {
      const text = await response.text();

      if (text) {
        body = {
          message: text,
        };
      }
    } catch {
      body = null;
    }
  }


  if (!response.ok) {
    if (response.status === 401) {
      clearAuthSession();
    }

    throw new Error(
      body?.message ||
        "Ocorreu um erro na comunicação com o servidor.",
    );
  }

  return body as T;
}


export async function registerRequest(
  payload: {
    nome: string;
    email: string;
    senha: string;
  },
): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>(
    "/api/auth/register",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}


export async function loginRequest(
  payload: {
    email: string;
    senha: string;
  },
): Promise<LoginResponse> {
  const response =
    await apiRequest<LoginResponse>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

  if (
    response.success &&
    response.token
  ) {
    saveAuthSession(response.token);
  }


  if (response.success) {
    if (
      typeof window !== "undefined"
    ) {
      localStorage.setItem(
        AUTHENTICATED_KEY,
        "true",
      );
    }
  }

  return response;
}

export async function getMe(): Promise<SessionResponse> {
  return apiRequest<SessionResponse>(
    "/api/auth/me",
    {
      method: "GET",
    },
  );
}


export async function logoutRequest(): Promise<ApiResponse> {
  try {
    return await apiRequest<ApiResponse>(
      "/api/auth/logout",
      {
        method: "POST",
      },
    );
  } finally {

    clearAuthSession();
  }
}


export async function apiGet<T>(
  url: string,
): Promise<T> {
  return apiRequest<T>(url, {
    method: "GET",
  });
}


export async function apiPost<T>(
  url: string,
  body?: unknown,
): Promise<T> {
  return apiRequest<T>(url, {
    method: "POST",
    body:
      body !== undefined
        ? JSON.stringify(body)
        : undefined,
  });
}


export async function apiPatch<T>(
  url: string,
  body?: unknown,
): Promise<T> {
  return apiRequest<T>(url, {
    method: "PATCH",
    body:
      body !== undefined
        ? JSON.stringify(body)
        : undefined,
  });
}


export async function apiDelete<T>(
  url: string,
): Promise<T> {
  return apiRequest<T>(url, {
    method: "DELETE",
  });
}
