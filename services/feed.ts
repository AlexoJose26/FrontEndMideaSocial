"use client";

import {
  apiDelete,
  apiGet,
  apiPost,
} from "@/lib/api";

export type PublicacaoTipo =
  | "texto"
  | "livro"
  | "leitura"
  | "critica";

export interface FeedUsuario {
  id: string;
  nome: string;
  fotoPerfil?: string | null;
}

export interface FeedLivro {
  id: string;
  titulo: string;
  autor?: string | null;
  capa?: string | null;
}

export interface FeedEstatisticas {
  visualizacoes: number;
  curtidas: number;
  comentarios: number;
  partilhas: number;
}

export interface FeedPost {
  id: string;
  usuarioId: string;
  livroId?: string | null;
  conteudo?: string | null;
  tipo: PublicacaoTipo;
  createdAt?: string | Date;
  updatedAt?: string | Date;

  usuario?: FeedUsuario | null;
  livro?: FeedLivro | null;

  estatisticas?: FeedEstatisticas | null;

  curtido?: boolean;
  compartilhado?: boolean;
}

export interface FeedResponse {
  success: boolean;
  message?: string;
  posts?: FeedPost[];
  feed?: FeedPost[];
  publicacoes?: FeedPost[];
  data?: FeedPost[];
  total?: number;
}

export interface PublicacaoResponse {
  success: boolean;
  message?: string;
  post?: FeedPost;
  publicacao?: FeedPost;
}

export interface CriarPublicacaoPayload {
  conteudo?: string;
  tipo?: PublicacaoTipo;
  livroId?: string | null;
}

export const feedService = {
  async listar(params?: {
    offset?: number;
    limit?: number;
    usuarioId?: string;
    tipo?: PublicacaoTipo;
  }): Promise<FeedPost[]> {
    const query = new URLSearchParams();

    if (params?.offset !== undefined) {
      query.set("offset", String(params.offset));
    }

    if (params?.limit !== undefined) {
      query.set("limit", String(params.limit));
    }

    if (params?.usuarioId) {
      query.set("usuarioId", params.usuarioId);
    }

    if (params?.tipo) {
      query.set("tipo", params.tipo);
    }

    const url = query.toString()
      ? `/api/feed?${query.toString()}`
      : "/api/feed";

    const response =
      await apiGet<FeedResponse>(url);

    return (
      response.posts ??
      response.feed ??
      response.publicacoes ??
      response.data ??
      []
    );
  },

  async listarPublicacoes(params?: {
    offset?: number;
    limit?: number;
    usuarioId?: string;
    tipo?: PublicacaoTipo;
  }): Promise<FeedPost[]> {
    return this.listar(params);
  },

  async obter(id: string): Promise<FeedPost | null> {
    if (!id) {
      return null;
    }

    const response =
      await apiGet<PublicacaoResponse>(
        `/api/feed/${encodeURIComponent(id)}`,
      );

    return response.post ??
      response.publicacao ??
      null;
  },

  async criar(
    dados: CriarPublicacaoPayload,
  ): Promise<FeedPost | null> {
    const response =
      await apiPost<PublicacaoResponse>(
        "/api/feed",
        dados,
      );

    return response.post ??
      response.publicacao ??
      null;
  },

  async criarPublicacao(
    dados: CriarPublicacaoPayload,
  ): Promise<FeedPost | null> {
    return this.criar(dados);
  },

  async remover(id: string): Promise<boolean> {
    if (!id) {
      throw new Error("ID da publicação é obrigatório.");
    }

    await apiDelete(
      `/api/feed/${encodeURIComponent(id)}`,
    );

    return true;
  },

  async excluir(id: string): Promise<boolean> {
    return this.remover(id);
  },
};
