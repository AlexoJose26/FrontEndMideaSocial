import { apiGet, apiPost, apiPut, apiDelete } from "./api";

export const usuariosService = {
  listar: () => apiGet("/usuarios"),

  buscar: (id: string) => apiGet(`/usuarios/${id}`),

  criar: (data: any) => apiPost("/usuarios", data),

  atualizar: (id: string, data: any) =>
    apiPut(`/usuarios/${id}`, data),

  remover: (id: string) =>
    apiDelete(`/usuarios/${id}`),
};
