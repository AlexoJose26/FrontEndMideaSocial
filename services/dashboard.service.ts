import { apiGet } from "./api";

export const dashboardService = {
  getStats: (userId: string) =>
    apiGet(`/estantes?usuario_id=${userId}`),
};
