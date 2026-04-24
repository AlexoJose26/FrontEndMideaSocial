import { apiGet, apiPost, apiPut, apiDelete } from "./api";

export const estantesService = {
  listar: (usuario_id: string) =>
    apiGet(`/estantes?usuario_id=${usuario_id}`),

  adicionar: (usuario_id: string, livro_id: string, status: string) =>
    apiPost("/estantes", { usuario_id, livro_id, status }),

  atualizar: (id: number, status: string) =>
    apiPut(`/estantes/${id}`, { status }),

  remover: (id: number) =>
    apiDelete(`/estantes/${id}`),
};
