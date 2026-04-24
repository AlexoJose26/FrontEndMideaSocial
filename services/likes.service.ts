import { apiPost } from "./api";

export const likesService = {
  likePost: (postId: string, userId: string) =>
    apiPost("/likes", { postId, userId }),
};
