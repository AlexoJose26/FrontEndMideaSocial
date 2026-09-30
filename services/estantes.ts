"use client";

import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from "@/lib/api";

export type EstanteStatus =
  | "quero_ler"
  | "lendo"
  | "lido";

export interface EstanteLivro {
  id: string;
  titulo: string;
  autor?: string | null;
  capa?: string | null;
}

export interface Estante {
  id: string;
  usuarioId: string;
  livroId: string;
  status: EstanteStatus;
  progresso?: number | null;
  nota?: number | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  livro?: EstanteLivro | null;
}

export interface ListaEstantesResponse {
  success: boolean;
  message?: string;
  estantes?: Estante[];
  data?: Estante[];
  total?: number;
}

export interface EstanteResponse {
  success: boolean;
  message?: string;
  estante?: Estante;
}

export interface EstantePayload {
  livroId: string;
  status?: EstanteStatus;
  progresso?: number;
  nota?: number | null;
}

export const estantesService = {
  /**
   * Lista as estantes.
   */
  async listar(params?: {
    usuarioId?: string;
    status?: EstanteStatus;
    limit?: number;
    offset?: number;
  }): Promise<Estante[]> {
    const query = new URLSearchParams();

    if (params?.usuarioId) {
      query.set("usuarioId", params.usuarioId);
    }

    if (params?.status) {
      query.set("status", params.status);
    }

    if (params?.limit !== undefined) {
      query.set("limit", String(params.limit));
    }

    if (params?.offset !== undefined) {
      query.set("offset", String(params.offset));
    }

    const queryString = query.toString();

    const url = queryString
      ? `/api/estantes?${queryString}`
      : "/api/estantes";

    const response =
      await apiGet<ListaEstantesResponse>(url);

    if (!response?.success) {
      throw new Error(
        response?.message ||
          "Não foi possível carregar a estante.",
      );
    }

    return response.estantes ?? response.data ?? [];
  },

  /**
   * Lista a estante de um utilizador específico.
   */
  async listarDoUsuario(
    usuarioId: string,
  ): Promise<Estante[]> {
    if (!usuarioId) {
      return [];
    }

    return this.listar({
      usuarioId,
    });
  },

  /**
   * Lista livros filtrando pelo estado.
   */
  async listarPorStatus(
    status: EstanteStatus,
  ): Promise<Estante[]> {
    return this.listar({
      status,
    });
  },

  /**
   * Obtém uma entrada específica da estante.
   */
  async obter(
    id: string,
  ): Promise<Estante | null> {
    if (!id) {
      return null;
    }

    const response =
      await apiGet<EstanteResponse>(
        `/api/estantes/${encodeURIComponent(id)}`,
      );

    if (!response?.success) {
      throw new Error(
        response?.message ||
          "Não foi possível carregar o livro da estante.",
      );
    }

    return response.estante ?? null;
  },

  /**
   * Adiciona um livro à estante.
   */
  async adicionar(
    dados: EstantePayload,
  ): Promise<Estante | null> {
    if (!dados?.livroId) {
      throw new Error(
        "O livro é obrigatório.",
      );
    }

    const response =
      await apiPost<EstanteResponse>(
        "/api/estantes",
        dados,
      );

    if (!response?.success) {
      throw new Error(
        response?.message ||
          "Não foi possível adicionar o livro à estante.",
      );
    }

    return response.estante ?? null;
  },

  /**
   * Alias para adicionar.
   */
  async criar(
    dados: EstantePayload,
  ): Promise<Estante | null> {
    return this.adicionar(dados);
  },

  /**
   * Atualiza uma entrada da estante.
   */
  async atualizar(
    id: string,
    dados: Partial<{
      status: EstanteStatus;
      progresso: number;
      nota: number | null;
    }>,
  ): Promise<Estante | null> {
    if (!id) {
      throw new Error(
        "ID da estante é obrigatório.",
      );
    }

    const response =
      await apiPatch<EstanteResponse>(
        `/api/estantes/${encodeURIComponent(id)}`,
        dados,
      );

    if (!response?.success) {
      throw new Error(
        response?.message ||
          "Não foi possível atualizar a estante.",
      );
    }

    return response.estante ?? null;
  },

  /**
   * Altera o estado de leitura.
   */
  async alterarStatus(
    id: string,
    status: EstanteStatus,
  ): Promise<Estante | null> {
    return this.atualizar(id, {
      status,
    });
  },

  /**
   * Atualiza o progresso da leitura.
   */
  async atualizarProgresso(
    id: string,
    progresso: number,
  ): Promise<Estante | null> {
    const valor = Math.min(
      100,
      Math.max(0, Number(progresso) || 0),
    );

    return this.atualizar(id, {
      progresso: valor,
    });
  },

  /**
   * Avalia um livro.
   */
  async avaliar(
    id: string,
    nota: number | null,
  ): Promise<Estante | null> {
    let valor = nota;

    if (valor !== null) {
      valor = Math.min(
        5,
        Math.max(0, Number(valor) || 0),
      );
    }

    return this.atualizar(id, {
      nota: valor,
    });
  },

  /**
   * Remove um livro da estante.
   */
  async remover(
    id: string,
  ): Promise<boolean> {
    if (!id) {
      throw new Error(
        "ID da estante é obrigatório.",
      );
    }

    const response =
      await apiDelete<{
        success?: boolean;
        message?: string;
      }>(
        `/api/estantes/${encodeURIComponent(id)}`,
      );

    if (
      response &&
      typeof response === "object" &&
      "success" in response &&
      response.success === false
    ) {
      throw new Error(
        response.message ||
          "Não foi possível remover o livro da estante.",
      );
    }

    return true;
  },

  /**
   * Alias para remover.
   */
  async excluir(
    id: string,
  ): Promise<boolean> {
    return this.remover(id);
  },
};
