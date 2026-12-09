export const POST_CATEGORIES = [
  "illustration",
  "photography",
  "design",
  "drawing_painting",
  "animation",
  "music",
  "writing",
  "other",
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number];

export const POST_CATEGORY_LABELS: Record<PostCategory, string> = {
  illustration: "Illustration",
  photography: "Photography",
  design: "Design",
  drawing_painting: "Drawing / Painting",
  animation: "Animation",
  music: "Music",
  writing: "Writing",
  other: "Other",
};

export type PostMediaType = "image" | "video" | "audio" | "document";
export type PostUploadFormat = "single" | "before_after" | "multiple";
export type PostMediaRole = "before" | "after";
export type WritingUploadFormat = "text" | "document" | "images" | "designed_text" | "booklet";
export type WritingType = "poetry" | "story" | "article" | "lyrics" | "essay" | "other";

export interface WritingDesign {
  background: "paper" | "lavender" | "peach" | "midnight";
  font: "serif" | "sans" | "mono";
  textColor: "ink" | "brand" | "light";
}

export interface WritingDraft {
  format: WritingUploadFormat | null;
  writingType: WritingType;
  textContent: string;
  designedText: string;
  document: File | null;
  images: PostMediaDraft[];
  pages: PostMediaDraft[];
  design: WritingDesign;
}

export interface PostMediaAsset {
  url: string;
  publicId?: string;
  fileName?: string;
  role?: PostMediaRole;
}

export interface PostMediaDraft {
  key: string;
  file?: File;
  url?: string;
  role?: PostMediaRole;
}

export type PostMediaManifestEntry =
  | { source: "upload"; fileIndex: number; role?: PostMediaRole }
  | { source: "existing"; url: string; role?: PostMediaRole };

export interface PostAuthor {
  _id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
}

export interface Post {
  _id: string;
  author: PostAuthor;
  title: string;
  description: string;
  mediaUrl: string;
  mediaFileName?: string;
  mediaType: PostMediaType | null;
  uploadFormat?: PostUploadFormat;
  mediaAssets?: PostMediaAsset[];
  writingFormat?: WritingUploadFormat;
  writingType?: WritingType;
  contentText?: string;
  writingDesign?: WritingDesign;
  hashtags: string[];
  mediaUrls: string[];
  category: PostCategory;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  isPublished: boolean;
  isShowcase?: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostInput {
  title: string;
  description: string;
  category: PostCategory;
  uploadFormat?: PostUploadFormat;
  writingFormat?: WritingUploadFormat;
  writingType?: WritingType;
  contentText?: string;
  writingDesign?: WritingDesign;
  hashtags: string[];
}

export interface UpdatePostInput {
  title?: string;
  description?: string;
  category?: PostCategory;
  uploadFormat?: PostUploadFormat;
  hashtags?: string[];
}

export interface PostsPage {
  data: Post[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
