import { apiGet, apiPost, apiPut, apiDelete } from "./api";

export const livrosService = {
  listar: () => apiGet("/livros"),

  buscar: (id: string) => apiGet(`/livros/${id}`),

  criar: (data: any) => apiPost("/livros", data),

  atualizar: (id: string, data: any) =>
    apiPut(`/livros/${id}`, data),

  remover: (id: string) =>
    apiDelete(`/livros/${id}`),
};
