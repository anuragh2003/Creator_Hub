import apiClient from "../../../services/api";
import type { PostsPage } from "../../posts/types";
import type {
  SavedCollection,
  SavedPostIds,
  SavedPostResult,
  SavedPostStatus,
} from "../types";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const savedApi = {
  getSavedPostIds: () =>
    apiClient.get<ApiEnvelope<SavedPostIds>>("/saved/ids"),
  getSavedStatus: (postId: string) =>
    apiClient.get<ApiEnvelope<SavedPostStatus>>(
      `/saved/${encodeURIComponent(postId)}/status`
    ),
  getSavedPosts: (page = 1, limit = 20) =>
    apiClient.get<PostsPage>("/saved", { params: { page, limit } }),
  getCollections: () =>
    apiClient.get<ApiEnvelope<SavedCollection[]>>("/saved/collections"),
  getCollectionPosts: (collectionId: string, page = 1, limit = 20) =>
    apiClient.get<PostsPage>(
      `/saved/collections/${encodeURIComponent(collectionId)}/posts`,
      { params: { page, limit } }
    ),
  savePost: (postId: string, collectionIds: string[] = []) =>
    apiClient.post<ApiEnvelope<SavedPostResult>>(
      `/saved/${encodeURIComponent(postId)}`,
      { collectionIds }
    ),
  unsavePost: (postId: string) =>
    apiClient.delete<ApiEnvelope<SavedPostResult>>(
      `/saved/${encodeURIComponent(postId)}`
    ),
  createCollection: (name: string) =>
    apiClient.post<ApiEnvelope<SavedCollection>>("/saved/collections", { name }),
  renameCollection: (collectionId: string, name: string) =>
    apiClient.patch<ApiEnvelope<SavedCollection>>(
      `/saved/collections/${encodeURIComponent(collectionId)}`,
      { name }
    ),
  deleteCollection: (collectionId: string) =>
    apiClient.delete<ApiEnvelope<{ collectionId: string }>>(
      `/saved/collections/${encodeURIComponent(collectionId)}`
    ),
  addPostToCollection: (collectionId: string, postId: string) =>
    apiClient.post<ApiEnvelope<{ added: boolean; collectionId: string }>>(
      `/saved/collections/${encodeURIComponent(collectionId)}/posts/${encodeURIComponent(postId)}`
    ),
  removePostFromCollection: (collectionId: string, postId: string) =>
    apiClient.delete<ApiEnvelope<{ removed: boolean; collectionId: string }>>(
      `/saved/collections/${encodeURIComponent(collectionId)}/posts/${encodeURIComponent(postId)}`
    ),
};

