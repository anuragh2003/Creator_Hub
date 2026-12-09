import type { PostMediaType } from "../../posts/types";

export interface SavedCollection {
  _id: string;
  name: string;
  isDefault: boolean;
  postCount: number;
  thumbnailUrl: string;
  thumbnailMediaType: PostMediaType | null;
}

export interface SavedPostStatus {
  saved: boolean;
  collectionIds: string[];
}

export interface SavedPostIds {
  postIds: string[];
}

export interface SavedPostResult {
  saved: boolean;
  collectionIds?: string[];
}
