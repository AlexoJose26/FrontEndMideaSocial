"use client";

import { apiGet } from "@/lib/api";

export interface EstatisticasPlataforma {
  usuarios: number;
  livros: number;
  publicacoes: number;
  criticas: number;
  curtidas: number;
  comentarios: number;
  partilhas: number;
  estantes: number;
}

export interface EstatisticasUtilizador {
  publicacoes: number;
  criticas: number;
  curtidas: number;
  comentarios: number;
  partilhas: number;
}

export interface EstatisticasEstante {
  queroLer: number;
  lendo: number;
  lido: number;
  total: number;
}

export interface PublicacoesPorTipo {
  tipo: string;
  total: number;
}

export interface Estatisticas {
  plataforma: EstatisticasPlataforma;
  utilizador: EstatisticasUtilizador;
  estante: EstatisticasEstante;
  publicacoesPorTipo: PublicacoesPorTipo[];
}

export interface EstatisticasResponse {
  success: boolean;
  message?: string;
  estatisticas?: Estatisticas;
}

export const estatisticasService = {
  async obter(): Promise<Estatisticas | null> {
    const response =
      await apiGet<EstatisticasResponse>(
        "/api/estatisticas",
      );

    return response.estatisticas ?? null;
  },

  async gerais(): Promise<Estatisticas | null> {
    return this.obter();
  },
};
