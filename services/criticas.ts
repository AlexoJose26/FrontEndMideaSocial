"use client";

import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from "@/lib/api";

export interface CriticaUsuario {
  id: string;
  nome: string;
  fotoPerfil?: string | null;
}

export interface CriticaLivro {
  id: string;
  titulo: string;
  autor?: string | null;
  capa?: string | null;
}

export interface Critica {
  id: string;
  usuarioId: string;
  livroId: string;
  titulo?: string | null;
  conteudo: string;
  avaliacao?: number | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;

  usuario?: CriticaUsuario | null;
  livro?: CriticaLivro | null;
}

export interface ListaCriticasResponse {
  success: boolean;
  message?: string;
  criticas?: Critica[];
  data?: Critica[];
  total?: number;
}

export interface CriticaResponse {
  success: boolean;
  message?: string;
  critica?: Critica;
}

export interface CriarCriticaPayload {
  livroId: string;
  titulo?: string;
  conteudo: string;
  avaliacao?: number;
}

export const criticasService = {
  async listar(params?: {
    usuarioId?: string;
    livroId?: string;
    limit?: number;
    offset?: number;
  }): Promise<Critica[]> {
    const query = new URLSearchParams();

    if (params?.usuarioId) {
      query.set("usuarioId", params.usuarioId);
    }

    if (params?.livroId) {
      query.set("livroId", params.livroId);
    }

    if (params?.limit !== undefined) {
      query.set("limit", String(params.limit));
    }

    if (params?.offset !== undefined) {
      query.set("offset", String(params.offset));
    }

    const url = query.toString()
      ? `/api/criticas?${query.toString()}`
      : "/api/criticas";

    const response =
      await apiGet<ListaCriticasResponse>(url);

    return response.criticas ?? response.data ?? [];
  },

  async listarDoLivro(
    livroId: string,
  ): Promise<Critica[]> {
    return this.listar({
      livroId,
    });
  },

  async listarDoUsuario(
    usuarioId: string,
  ): Promise<Critica[]> {
    return this.listar({
      usuarioId,
    });
  },

  async obter(id: string): Promise<Critica | null> {
    if (!id) {
      return null;
    }

    const response =
      await apiGet<CriticaResponse>(
        `/api/criticas/${encodeURIComponent(id)}`,
      );

    return response.critica ?? null;
  },

  async criar(
    dados: CriarCriticaPayload,
  ): Promise<Critica | null> {
    const response =
      await apiPost<CriticaResponse>(
        "/api/criticas",
        dados,
      );

    return response.critica ?? null;
  },

  async atualizar(
    id: string,
    dados: Partial<{
      titulo: string;
      conteudo: string;
      avaliacao: number;
    }>,
  ): Promise<Critica | null> {
    if (!id) {
      throw new Error("ID da crítica é obrigatório.");
    }

    const response =
      await apiPatch<CriticaResponse>(
        `/api/criticas/${encodeURIComponent(id)}`,
        dados,
      );

    return response.critica ?? null;
  },

  async remover(id: string): Promise<boolean> {
    if (!id) {
      throw new Error("ID da crítica é obrigatório.");
    }

    await apiDelete(
      `/api/criticas/${encodeURIComponent(id)}`,
    );

    return true;
  },

  async excluir(id: string): Promise<boolean> {
    return this.remover(id);
  },
};
