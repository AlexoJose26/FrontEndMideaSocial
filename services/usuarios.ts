"use client";

import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  type UsuarioAPI,
} from "@/lib/api";

export interface Usuario extends UsuarioAPI {
  email: string;
  fotoPerfil?: string | null;
  bio?: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface ListaUsuariosResponse {
  success: boolean;
  message?: string;
  usuarios?: Usuario[];
  data?: Usuario[];
  total?: number;
}

export interface UsuarioResponse {
  success: boolean;
  message?: string;
  user?: Usuario;
  usuario?: Usuario;
}

export interface AtualizarUsuarioPayload {
  nome?: string;
  email?: string;
  bio?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
}

export const usuariosService = {
  async listar(params?: {
    busca?: string;
    limit?: number;
    offset?: number;
  }): Promise<Usuario[]> {
    const query = new URLSearchParams();

    if (params?.busca) {
      query.set("busca", params.busca);
    }

    if (params?.limit !== undefined) {
      query.set("limit", String(params.limit));
    }

    if (params?.offset !== undefined) {
      query.set("offset", String(params.offset));
    }

    const url = query.toString()
      ? `/api/usuarios?${query.toString()}`
      : "/api/usuarios";

    const response =
      await apiGet<ListaUsuariosResponse>(url);

    return response.usuarios ?? response.data ?? [];
  },

  async obter(id: string): Promise<Usuario | null> {
    if (!id) {
      return null;
    }

    const response =
      await apiGet<UsuarioResponse>(
        `/api/usuarios/${encodeURIComponent(id)}`,
      );

    return response.user ?? response.usuario ?? null;
  },

  async obterPorId(id: string): Promise<Usuario | null> {
    return this.obter(id);
  },

  async atualizar(
    id: string,
    dados: AtualizarUsuarioPayload,
  ): Promise<Usuario | null> {
    if (!id) {
      throw new Error("ID do usuário é obrigatório.");
    }

    const response =
      await apiPatch<UsuarioResponse>(
        `/api/usuarios/${encodeURIComponent(id)}`,
        dados,
      );

    return response.user ?? response.usuario ?? null;
  },

  async atualizarPerfil(
    dados: AtualizarUsuarioPayload,
  ): Promise<Usuario | null> {
    const response =
      await apiPatch<UsuarioResponse>(
        "/api/usuarios",
        dados,
      );

    return response.user ?? response.usuario ?? null;
  },

  async criar(dados: {
    nome: string;
    email: string;
    senha: string;
  }): Promise<Usuario | null> {
    const response =
      await apiPost<UsuarioResponse>(
        "/api/usuarios",
        dados,
      );

    return response.user ?? response.usuario ?? null;
  },

  async remover(id: string): Promise<boolean> {
    if (!id) {
      throw new Error("ID do usuário é obrigatório.");
    }

    await apiDelete(
      `/api/usuarios/${encodeURIComponent(id)}`,
    );

    return true;
  },
};
