"use client";

import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from "@/lib/api";

export interface Livro {
  id: string;
  googleBooksId?: string | null;
  titulo: string;
  autor?: string | null;
  descricao?: string | null;
  capa?: string | null;
  isbn?: string | null;
  categoria?: string | null;
  paginas?: number | null;
  publicadoEm?: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface ListaLivrosResponse {
  success: boolean;
  message?: string;
  livros?: Livro[];
  data?: Livro[];
  total?: number;
}

export interface LivroResponse {
  success: boolean;
  message?: string;
  livro?: Livro;
}

export interface LivroPayload {
  googleBooksId?: string | null;
  titulo: string;
  autor?: string | null;
  descricao?: string | null;
  capa?: string | null;
  isbn?: string | null;
  categoria?: string | null;
  paginas?: number | null;
  publicadoEm?: string | null;
}

export const livrosService = {
  async listar(params?: {
    busca?: string;
    categoria?: string;
    autor?: string;
    limit?: number;
    offset?: number;
  }): Promise<Livro[]> {
    const query = new URLSearchParams();

    if (params?.busca) {
      query.set("busca", params.busca);
    }

    if (params?.categoria) {
      query.set("categoria", params.categoria);
    }

    if (params?.autor) {
      query.set("autor", params.autor);
    }

    if (params?.limit !== undefined) {
      query.set("limit", String(params.limit));
    }

    if (params?.offset !== undefined) {
      query.set("offset", String(params.offset));
    }

    const url = query.toString()
      ? `/api/livros?${query.toString()}`
      : "/api/livros";

    const response =
      await apiGet<ListaLivrosResponse>(url);

    return response.livros ?? response.data ?? [];
  },

  async buscar(termo: string): Promise<Livro[]> {
    return this.listar({
      busca: termo,
    });
  },

  async obter(id: string): Promise<Livro | null> {
    if (!id) {
      return null;
    }

    const response =
      await apiGet<LivroResponse>(
        `/api/livros/${encodeURIComponent(id)}`,
      );

    return response.livro ?? null;
  },

  async obterPorId(id: string): Promise<Livro | null> {
    return this.obter(id);
  },

  async criar(
    dados: LivroPayload,
  ): Promise<Livro | null> {
    const response =
      await apiPost<LivroResponse>(
        "/api/livros",
        dados,
      );

    return response.livro ?? null;
  },

  async atualizar(
    id: string,
    dados: Partial<LivroPayload>,
  ): Promise<Livro | null> {
    if (!id) {
      throw new Error("ID do livro é obrigatório.");
    }

    const response =
      await apiPatch<LivroResponse>(
        `/api/livros/${encodeURIComponent(id)}`,
        dados,
      );

    return response.livro ?? null;
  },

  async remover(id: string): Promise<boolean> {
    if (!id) {
      throw new Error("ID do livro é obrigatório.");
    }

    await apiDelete(
      `/api/livros/${encodeURIComponent(id)}`,
    );

    return true;
  },

  async excluir(id: string): Promise<boolean> {
    return this.remover(id);
  },
};
