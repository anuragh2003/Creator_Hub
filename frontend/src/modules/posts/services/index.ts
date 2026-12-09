import apiClient from "../../../services/api";
import type {
  CreatePostInput,
  Post,
  PostsPage,
  PostMediaManifestEntry,
  UpdatePostInput,
} from "../types";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

function createPostFormData(
  input: CreatePostInput | UpdatePostInput,
  media: File[] = [],
  manifest?: PostMediaManifestEntry[]
): FormData {
  const formData = new FormData();
  if (input.title !== undefined) formData.append("title", input.title);
  if (input.description !== undefined) formData.append("description", input.description);
  if (input.category !== undefined) formData.append("category", input.category);
  if (input.uploadFormat !== undefined) formData.append("uploadFormat", input.uploadFormat);
  if ("writingFormat" in input && input.writingFormat !== undefined) {
    formData.append("writingFormat", input.writingFormat);
  }
  if ("writingType" in input && input.writingType !== undefined) {
    formData.append("writingType", input.writingType);
  }
  if ("contentText" in input && input.contentText !== undefined) {
    formData.append("contentText", input.contentText);
  }
  if ("writingDesign" in input && input.writingDesign !== undefined) {
    formData.append("writingDesign", JSON.stringify(input.writingDesign));
  }
  if (input.hashtags !== undefined) formData.append("hashtags", JSON.stringify(input.hashtags));
  media.forEach((file) => formData.append("media", file));
  if (manifest !== undefined) formData.append("mediaManifest", JSON.stringify(manifest));
  return formData;
}

export const postsApi = {
  createPost: (
    input: CreatePostInput,
    media: File[],
    manifest?: PostMediaManifestEntry[]
  ) => {
    return apiClient.post<{ data: Post }>("/posts", createPostFormData(input, media, manifest), {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120_000,
    });
  },
  updatePost: (
    postId: string,
    input: UpdatePostInput,
    media: File[] = [],
    manifest?: PostMediaManifestEntry[]
  ) =>
    apiClient.put<ApiEnvelope<Post>>(
      `/posts/${encodeURIComponent(postId)}`,
      createPostFormData(input, media, manifest),
      { headers: { "Content-Type": "multipart/form-data" }, timeout: 120_000 }
    ),
  deletePost: (postId: string) =>
    apiClient.delete<ApiEnvelope<{ postId: string; mediaCleanupFailed: boolean }>>(
      `/posts/${encodeURIComponent(postId)}`
    ),
  getFeed: (page = 1, limit = 20) =>
    apiClient.get<PostsPage>("/posts/feed", { params: { page, limit } }),
  getMyPosts: (page = 1, limit = 20) =>
    apiClient.get<PostsPage>("/posts/mine", { params: { page, limit } }),
  getPostById: (postId: string) =>
    apiClient.get<{ data: Post }>(`/posts/${encodeURIComponent(postId)}`),
};
