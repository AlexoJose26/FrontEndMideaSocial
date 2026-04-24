import { apiGet, apiPost, apiPut, apiDelete } from "./api";

export const criticasService = {
  listar: (livro_id?: string) =>
    apiGet(`/criticas${livro_id ? `?livro_id=${livro_id}` : ""}`),

  criar: (usuario_id: string, livro_id: string, texto: string, nota: number) =>
    apiPost("/criticas", { usuario_id, livro_id, texto, nota }),

  atualizar: (id: number, texto: string) =>
    apiPut(`/criticas/${id}`, { texto }),

  remover: (id: number) =>
    apiDelete(`/criticas/${id}`),
};
