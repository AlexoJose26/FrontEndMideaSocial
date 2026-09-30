"use client";

import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from "@/lib/api";

export interface ComentarioUsuario {
  id: string;
  nome: string;
  fotoPerfil?: string | null;
}

export interface Comentario {
  id: string;
  usuarioId: string;
  publicacaoId: string;
  parentId?: string | null;
  conteudo: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;

  usuario?: ComentarioUsuario | null;

  respostas?: Comentario[];
}

export interface ListaComentariosResponse {
  success: boolean;
  message?: string;
  comentarios?: Comentario[];
  data?: Comentario[];
  total?: number;
}

export interface ComentarioResponse {
  success: boolean;
  message?: string;
  comentario?: Comentario;
}

export const comentariosService = {
  async listar(
    publicacaoId: string,
    params?: {
      limit?: number;
      offset?: number;
    },
  ): Promise<Comentario[]> {
    if (!publicacaoId) {
      return [];
    }

    const query = new URLSearchParams();

    query.set(
      "publicacaoId",
      publicacaoId,
    );

    if (params?.limit !== undefined) {
      query.set(
        "limit",
        String(params.limit),
      );
    }

    if (params?.offset !== undefined) {
      query.set(
        "offset",
        String(params.offset),
      );
    }

    const response =
      await apiGet<ListaComentariosResponse>(
        `/api/comentarios?${query.toString()}`,
      );

    return (
      response.comentarios ??
      response.data ??
      []
    );
  },

  async obter(
    id: string,
  ): Promise<Comentario | null> {
    if (!id) {
      return null;
    }

    const response =
      await apiGet<ComentarioResponse>(
        `/api/comentarios/${encodeURIComponent(id)}`,
      );

    return response.comentario ?? null;
  },

  async criar(dados: {
    publicacaoId: string;
    conteudo: string;
    parentId?: string | null;
  }): Promise<Comentario | null> {
    const response =
      await apiPost<ComentarioResponse>(
        "/api/comentarios",
        dados,
      );

    return response.comentario ?? null;
  },

  async responder(
    publicacaoId: string,
    conteudo: string,
    parentId: string,
  ): Promise<Comentario | null> {
    return this.criar({
      publicacaoId,
      conteudo,
      parentId,
    });
  },

  async atualizar(
    id: string,
    conteudo: string,
  ): Promise<Comentario | null> {
    if (!id) {
      throw new Error(
        "ID do comentário é obrigatório.",
      );
    }

    const response =
      await apiPatch<ComentarioResponse>(
        `/api/comentarios/${encodeURIComponent(id)}`,
        {
          conteudo,
        },
      );

    return response.comentario ?? null;
  },

  async remover(id: string): Promise<boolean> {
    if (!id) {
      throw new Error(
        "ID do comentário é obrigatório.",
      );
    }

    await apiDelete(
      `/api/comentarios/${encodeURIComponent(id)}`,
    );

    return true;
  },

  async excluir(id: string): Promise<boolean> {
    return this.remover(id);
  },
};
