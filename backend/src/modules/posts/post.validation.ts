import { z } from "zod";
import {
  POST_CATEGORIES,
  WRITING_BACKGROUNDS,
  WRITING_FONTS,
  WRITING_TEXT_COLORS,
  WRITING_TYPES,
  WRITING_UPLOAD_FORMATS,
} from "./post.model.js";

const uploadFormatSchema = z.enum(["single", "before_after", "multiple"]);
const mediaRoleSchema = z.enum(["before", "after"]);
export const mediaManifestSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value;
    }
  },
  z.array(
    z.discriminatedUnion("source", [
      z.object({
        source: z.literal("upload"),
        fileIndex: z.number().int().nonnegative(),
        role: mediaRoleSchema.optional(),
      }),
      z.object({
        source: z.literal("existing"),
        url: z.string().url(),
        role: mediaRoleSchema.optional(),
      }),
    ])
  ).max(6, "A post can have at most 6 images")
);
export type PostMediaManifestEntry = z.infer<typeof mediaManifestSchema>[number];

const writingDesignFieldsSchema = z.object({
  background: z.enum(WRITING_BACKGROUNDS),
  font: z.enum(WRITING_FONTS),
  textColor: z.enum(WRITING_TEXT_COLORS),
}).strict();
const writingDesignSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}, writingDesignFieldsSchema).optional();

const hashtagSchema = z
  .string()
  .trim()
  .transform((hashtag) => hashtag.replace(/^#+/, "").toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "Hashtags cannot be empty")
      .max(30, "Hashtags must be 30 characters or fewer")
      .regex(/^[a-z0-9_]+$/, "Hashtags can only contain letters, numbers, and underscores")
  );

const hashtagListSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value.split(",");
    }
  },
  z
    .array(hashtagSchema)
    .max(10, "A post can have at most 10 hashtags")
    .superRefine((hashtags, context) => {
      const length = hashtags.map((hashtag) => `#${hashtag}`).join(", ").length;
      if (length > 100) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Hashtags must be 100 characters or fewer",
        });
      }
    })
    .transform((hashtags) => [...new Set(hashtags)])
);

export const createPostSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().max(2000).optional(),
  category: z.enum(POST_CATEGORIES).optional(),
  uploadFormat: uploadFormatSchema.optional(),
  writingFormat: z.enum(WRITING_UPLOAD_FORMATS).optional(),
  writingType: z.enum(WRITING_TYPES).optional(),
  contentText: z.string().trim().max(20_000).optional(),
  writingDesign: writingDesignSchema,
  hashtags: hashtagListSchema.optional(),
  tags: hashtagListSchema.optional(),
  mediaManifest: mediaManifestSchema.optional(),
  isPublished: z.boolean().optional(),
}).superRefine((data, context) => {
  if (data.category === "writing") {
    if (!data.writingFormat) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["writingFormat"],
        message: "Choose a Writing upload option.",
      });
    }
    if (!data.writingType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["writingType"],
        message: "Choose a writing type.",
      });
    }
    if (
      (data.writingFormat === "text" || data.writingFormat === "designed_text") &&
      !data.contentText?.trim()
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contentText"],
        message: "Write some content before publishing.",
      });
    }
    if (data.writingFormat === "designed_text" && !data.writingDesign) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["writingDesign"],
        message: "Choose a design for your text post.",
      });
    }
    if (data.writingFormat !== "designed_text" && data.writingDesign) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["writingDesign"],
        message: "Design settings are only valid for Designed Text Posts.",
      });
    }
  } else if (
    data.writingFormat !== undefined ||
    data.writingType !== undefined ||
    data.contentText !== undefined ||
    data.writingDesign !== undefined
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["category"],
      message: "Writing-specific fields are only available for the Writing category.",
    });
  }
}).transform(({ hashtags, tags, ...post }) => ({
  ...post,
  hashtags: hashtags ?? tags ?? [],
}));

export type CreatePostInput = z.infer<typeof createPostSchema>;

const updatePostFieldsSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(120).optional(),
    description: z.string().trim().max(2000).optional(),
    category: z.enum(POST_CATEGORIES).optional(),
    uploadFormat: uploadFormatSchema.optional(),
    hashtags: hashtagListSchema.optional(),
    tags: hashtagListSchema.optional(),
    mediaManifest: mediaManifestSchema.optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "Update at least one post field"
  );

export const updatePostSchema = updatePostFieldsSchema.transform(({ hashtags, tags, ...post }) => ({
  ...post,
  ...(hashtags !== undefined || tags !== undefined
    ? { hashtags: hashtags ?? tags ?? [] }
    : {}),
}));

export type UpdatePostInput = z.infer<typeof updatePostSchema>;
