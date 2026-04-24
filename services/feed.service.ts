import { apiGet, apiPost } from "./api";

export const feedService = {
  listar: () => apiGet("/feed"),
  criarPost: (usuario_id: string, tipo: string) =>
    apiPost("/feed", { usuario_id, tipo }),
};
