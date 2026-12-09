import mongoose, { Schema } from "mongoose";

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

export const WRITING_UPLOAD_FORMATS = [
  "text",
  "document",
  "images",
  "designed_text",
  "booklet",
] as const;
export const WRITING_TYPES = ["poetry", "story", "article", "lyrics", "essay", "other"] as const;
export const WRITING_BACKGROUNDS = ["paper", "lavender", "peach", "midnight"] as const;
export const WRITING_FONTS = ["serif", "sans", "mono"] as const;
export const WRITING_TEXT_COLORS = ["ink", "brand", "light"] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number];

export type PostMediaType = "image" | "video" | "audio" | "document";
export type PostUploadFormat = "single" | "before_after" | "multiple";
export type PostMediaRole = "before" | "after";
export type WritingUploadFormat = (typeof WRITING_UPLOAD_FORMATS)[number];
export type WritingType = (typeof WRITING_TYPES)[number];

export interface IPostWritingDesign {
  background: (typeof WRITING_BACKGROUNDS)[number];
  font: (typeof WRITING_FONTS)[number];
  textColor: (typeof WRITING_TEXT_COLORS)[number];
}

export interface IPostMediaAsset {
  url: string;
  publicId?: string;
  fileName?: string;
  role?: PostMediaRole;
}

export interface IPost {
  _id: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  title: string;
  description: string;
  mediaUrl: string;
  mediaFileName?: string;
  mediaType: PostMediaType | null;
  uploadFormat: PostUploadFormat;
  mediaAssets: IPostMediaAsset[];
  writingFormat?: WritingUploadFormat;
  writingType?: WritingType;
  contentText?: string;
  writingDesign?: IPostWritingDesign;
  hashtags: string[];
  mediaUrls: string[];
  category: PostCategory;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  isPublished: boolean;
  isShowcase: boolean;
  showcaseKey?: string;
  isDemo: boolean;
  demoPostKey?: string;
  mediaPublicId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<IPost>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    mediaUrl: { type: String, default: "" },
    mediaFileName: { type: String, trim: true, maxlength: 255 },
    mediaPublicId: { type: String, trim: true },
    mediaType: { type: String, enum: ["image", "video", "audio", "document"], default: null },
    uploadFormat: {
      type: String,
      enum: ["single", "before_after", "multiple"],
      default: "single",
    },
    mediaAssets: {
      type: [
        new Schema<IPostMediaAsset>(
          {
            url: { type: String, required: true },
            publicId: { type: String, trim: true },
            fileName: { type: String, trim: true, maxlength: 255 },
            role: { type: String, enum: ["before", "after"] },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    writingFormat: { type: String, enum: WRITING_UPLOAD_FORMATS },
    writingType: { type: String, enum: WRITING_TYPES },
    contentText: { type: String, maxlength: 20_000 },
    writingDesign: {
      background: { type: String, enum: WRITING_BACKGROUNDS },
      font: { type: String, enum: WRITING_FONTS },
      textColor: { type: String, enum: WRITING_TEXT_COLORS },
    },
    hashtags: [{ type: String, lowercase: true, trim: true }],
    mediaUrls: [{ type: String }],
    category: {
      type: String,
      enum: POST_CATEGORIES,
      default: "other",
    },
    tags: [{ type: String, lowercase: true, trim: true }],
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
    isPublished: { type: Boolean, default: true },
    isShowcase: { type: Boolean, default: false, index: true },
    showcaseKey: { type: String, trim: true },
    isDemo: { type: Boolean, default: false, index: true },
    demoPostKey: { type: String, trim: true },
  },
  { timestamps: true, versionKey: false }
);

postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ hashtags: 1 });
postSchema.index({ tags: 1 });
postSchema.index({ category: 1 });
postSchema.index(
  { showcaseKey: 1 },
  { unique: true, partialFilterExpression: { showcaseKey: { $type: "string" } } }
);
postSchema.index(
  { demoPostKey: 1 },
  { unique: true, partialFilterExpression: { demoPostKey: { $type: "string" } } }
);

export const PostModel = mongoose.model<IPost>("Post", postSchema);
