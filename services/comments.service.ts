// services/comments.service.ts
import { apiGet, apiPost } from "./api";

export const commentsService = {
  listar: (postId: string) =>
    apiGet(`/comments?postId=${postId}`),

  criar: (postId: string, userId: string, text: string) =>
    apiPost("/comments", { postId, userId, text }),
};
