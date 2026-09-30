"use client";

import {
  apiDelete,
  apiGet,
  apiPost,
} from "@/lib/api";

export interface Partilha {
  id: string;
  usuarioId: string;
  publicacaoId: string;
  comentario?: string | null;
  createdAt?: string | Date;
}

export interface ListaPartilhasResponse {
  success: boolean;
  message?: string;
  partilhas?: Partilha[];
  data?: Partilha[];
  total?: number;
}

export interface PartilhaResponse {
  success: boolean;
  message?: string;
  partilha?: Partilha;
}

export const partilhasService = {
  async listar(
    publicacaoId: string,
  ): Promise<Partilha[]> {
    if (!publicacaoId) {
      return [];
    }

    const response =
      await apiGet<ListaPartilhasResponse>(
        `/api/partilhas?publicacaoId=${encodeURIComponent(
          publicacaoId,
        )}`,
      );

    return response.partilhas ?? response.data ?? [];
  },

  async criar(dados: {
    publicacaoId: string;
    comentario?: string | null;
  }): Promise<Partilha | null> {
    const response =
      await apiPost<PartilhaResponse>(
        "/api/partilhas",
        dados,
      );

    return response.partilha ?? null;
  },

  async partilhar(
    publicacaoId: string,
    comentario?: string | null,
  ): Promise<Partilha | null> {
    return this.criar({
      publicacaoId,
      comentario,
    });
  },

  async remover(id: string): Promise<boolean> {
    if (!id) {
      throw new Error(
        "ID da partilha é obrigatório.",
      );
    }

    await apiDelete(
      `/api/partilhas/${encodeURIComponent(id)}`,
    );

    return true;
  },

  async excluir(id: string): Promise<boolean> {
    return this.remover(id);
  },
};
