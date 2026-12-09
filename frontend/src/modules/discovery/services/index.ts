import apiClient from "../../../services/api";
import type { PostCategory, PostsPage } from "../../posts/types";

export const discoveryApi = {
  getExplore: (page = 1, limit = 20, category?: PostCategory) =>
    apiClient.get<PostsPage>("/discovery/explore", {
      params: { page, limit, ...(category ? { category } : {}) },
    }),
};
