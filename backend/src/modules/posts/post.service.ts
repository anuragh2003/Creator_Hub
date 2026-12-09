import { PostModel } from "./post.model.js";
import type {
  IPostWritingDesign,
  IPostMediaAsset,
  PostMediaRole,
  PostMediaType,
  PostUploadFormat,
  WritingType,
  WritingUploadFormat,
} from "./post.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { cloudinary } from "../../config/cloudinary.js";
import { env } from "../../config/env.js";
import { FollowModel } from "../social/follow.model.js";
import type {
  CreatePostInput,
  PostMediaManifestEntry,
  UpdatePostInput,
} from "./post.validation.js";
import { ensureDemoContent } from "./post.seed.js";

interface UploadedMedia {
  url: string;
  publicId: string;
  fileName: string;
  mediaType: PostMediaType;
}

interface ResolvedMedia extends IPostMediaAsset {
  mediaType: PostMediaType;
}

interface PendingMedia {
  file?: Express.Multer.File;
  existing?: ResolvedMedia;
  fileIndex?: number;
  role?: PostMediaRole;
  mediaType: PostMediaType;
}

const IMAGE_CATEGORIES = ["design", "photography", "drawing_painting"] as const;
const LEGACY_IMAGE_FORMAT_CATEGORIES = ["illustration"] as const;
const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const WRITING_IMAGE_TYPES: Record<string, string[]> = {
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
  ".webp": ["image/webp"],
};
const WRITING_DOCUMENT_TYPES: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword"],
  ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
};
const MAX_WRITING_FILE_SIZE = 10 * 1024 * 1024;

function isImageCategory(category: string): boolean {
  return IMAGE_CATEGORIES.some((candidate) => candidate === category);
}

function supportsImageFormats(category: string): boolean {
  // Keep accepting formats on existing Illustration posts after the category change.
  return isImageCategory(category) || LEGACY_IMAGE_FORMAT_CATEGORIES.some((candidate) => candidate === category);
}

function getMediaType(file: Express.Multer.File): PostMediaType {
  const extension = file.originalname.slice(file.originalname.lastIndexOf(".")).toLowerCase();
  if (
    file.mimetype.startsWith("application/") ||
    Object.prototype.hasOwnProperty.call(WRITING_DOCUMENT_TYPES, extension)
  ) {
    return "document";
  }
  return file.mimetype.startsWith("audio/")
    ? "audio"
    : file.mimetype.startsWith("video/")
      ? "video"
      : "image";
}

function getCloudinaryResourceType(mediaType: PostMediaType): "image" | "video" | "raw" {
  if (mediaType === "image") return "image";
  if (mediaType === "document") return "raw";
  return "video";
}

function isValidWritingImage(file: Express.Multer.File): boolean {
  const extension = file.originalname.slice(file.originalname.lastIndexOf(".")).toLowerCase();
  const allowedMimes = WRITING_IMAGE_TYPES[extension];
  if (
    !allowedMimes?.includes(file.mimetype) ||
    file.size > MAX_WRITING_FILE_SIZE
  ) {
    return false;
  }

  if (extension === ".jpg" || extension === ".jpeg") {
    return file.buffer.length >= 3 &&
      file.buffer[0] === 0xff &&
      file.buffer[1] === 0xd8 &&
      file.buffer[2] === 0xff;
  }
  if (extension === ".png") {
    return file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  return file.buffer.length >= 12 &&
    file.buffer.toString("ascii", 0, 4) === "RIFF" &&
    file.buffer.toString("ascii", 8, 12) === "WEBP";
}

function isValidWritingDocument(file: Express.Multer.File): boolean {
  const extension = file.originalname.slice(file.originalname.lastIndexOf(".")).toLowerCase();
  const allowedMimes = WRITING_DOCUMENT_TYPES[extension];
  if (
    !allowedMimes ||
    (file.mimetype !== "application/octet-stream" && !allowedMimes.includes(file.mimetype)) ||
    file.size > MAX_WRITING_FILE_SIZE
  ) {
    return false;
  }

  if (extension === ".pdf") {
    return file.buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (extension === ".doc") {
    return file.buffer.subarray(0, 8).equals(
      Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
    );
  }
  return file.buffer.length >= 4 &&
    file.buffer[0] === 0x50 &&
    file.buffer[1] === 0x4b &&
    file.buffer.includes(Buffer.from("[Content_Types].xml")) &&
    file.buffer.includes(Buffer.from("word/document.xml"));
}

function orderWritingFiles(
  files: Express.Multer.File[],
  manifest: PostMediaManifestEntry[] | undefined
): Express.Multer.File[] {
  if (!manifest) return files;
  if (manifest.length !== files.length) {
    throw ApiError.badRequest("Writing media manifest must include every uploaded file exactly once");
  }

  const usedIndexes = new Set<number>();
  const orderedFiles = manifest.map((entry) => {
    if (
      entry.source !== "upload" ||
      entry.fileIndex >= files.length ||
      usedIndexes.has(entry.fileIndex)
    ) {
      throw ApiError.badRequest("Writing media manifest contains an invalid file reference");
    }
    usedIndexes.add(entry.fileIndex);
    return files[entry.fileIndex];
  });
  if (usedIndexes.size !== files.length) {
    throw ApiError.badRequest("Every uploaded Writing file must be included in the manifest");
  }
  return orderedFiles;
}

function getWritingUploadFormat(
  format: WritingUploadFormat,
  requestedFormat: PostUploadFormat | undefined
): PostUploadFormat {
  const expected = format === "images" || format === "booklet" ? "multiple" : "single";
  if (requestedFormat !== undefined && requestedFormat !== expected) {
    throw ApiError.badRequest("Writing upload format does not match the selected Writing option");
  }
  return expected;
}

function validateWritingFiles(
  format: WritingUploadFormat,
  files: Express.Multer.File[]
): void {
  if (format === "text" || format === "designed_text") {
    if (files.length) throw ApiError.badRequest("This Writing option does not accept uploaded files");
    return;
  }
  if (format === "document") {
    if (files.length !== 1 || !isValidWritingDocument(files[0])) {
      throw ApiError.badRequest("Upload one valid PDF, DOC or DOCX file up to 10 MB");
    }
    return;
  }

  const minimum = format === "booklet" ? 2 : 1;
  if (
    files.length < minimum ||
    files.length > 6 ||
    files.some((file) => !isValidWritingImage(file))
  ) {
    throw ApiError.badRequest(
      format === "booklet"
        ? "A digital booklet requires 2 to 6 valid JPG, JPEG, PNG or WEBP page images"
        : "Upload 1 to 6 valid JPG, JPEG, PNG or WEBP writing images"
    );
  }
}

async function createWritingPost(
  userId: string,
  data: CreatePostInput,
  files: Express.Multer.File[]
) {
  const format = data.writingFormat;
  const writingType = data.writingType;
  if (!format || !writingType) {
    throw ApiError.badRequest("Choose a Writing upload option and writing type");
  }

  const orderedFiles = orderWritingFiles(files, data.mediaManifest);
  validateWritingFiles(format, orderedFiles);
  const uploadFormat = getWritingUploadFormat(format, data.uploadFormat);
  const uploaded = await uploadPostMediaFiles(orderedFiles);
  const assets: ResolvedMedia[] = uploaded.map((asset) => ({
    ...asset,
    mediaType: asset.mediaType,
  }));
  const {
    mediaManifest: _mediaManifest,
    uploadFormat: _requestedUploadFormat,
    writingFormat: _writingFormat,
    writingType: _writingType,
    writingDesign: _writingDesign,
    contentText: _contentText,
    hashtags,
    ...postFields
  } = data;

  let post;
  try {
    post = await PostModel.create({
      author: userId,
      ...postFields,
      writingFormat: format,
      writingType: writingType as WritingType,
      ...(data.contentText !== undefined ? { contentText: data.contentText } : {}),
      ...(data.writingDesign
        ? { writingDesign: data.writingDesign as IPostWritingDesign }
        : {}),
      uploadFormat,
      ...mediaFields(assets),
      hashtags,
      tags: hashtags,
    });
  } catch (error) {
    await cleanupUploadedMedia(uploaded);
    throw error;
  }
  await post.populate("author", "username displayName avatarUrl");
  return post;
}

async function uploadPostMedia(file: Express.Multer.File): Promise<UploadedMedia> {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw ApiError.badRequest("Post media uploads require Cloudinary configuration");
  }

  const mediaType = getMediaType(file);
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "creators-hub/posts",
        resource_type: getCloudinaryResourceType(mediaType),
      },
      (error, uploaded) => {
        if (error) {
          reject(error);
          return;
        }
        if (!uploaded) {
          reject(new Error("Cloudinary did not return an uploaded media asset"));
          return;
        }
        resolve({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          fileName: file.originalname,
          mediaType,
        });
      }
    );
    stream.end(file.buffer);
  });
}

async function uploadPostMediaFiles(files: Express.Multer.File[]): Promise<UploadedMedia[]> {
  const uploaded: UploadedMedia[] = [];
  try {
    for (const file of files) uploaded.push(await uploadPostMedia(file));
    return uploaded;
  } catch (error) {
    await Promise.all(
      uploaded.map(async (asset) => {
        try {
          await cloudinary.uploader.destroy(asset.publicId, {
            resource_type: getCloudinaryResourceType(asset.mediaType),
            invalidate: true,
          });
        } catch (cleanupError) {
          console.error("Could not clean up a partial Cloudinary post upload.", cleanupError);
        }
      })
    );
    throw error;
  }
}

function getExistingMedia(post: {
  mediaAssets?: Array<IPostMediaAsset>;
  mediaUrls?: string[];
  mediaUrl?: string;
  mediaPublicId?: string;
  mediaFileName?: string;
  mediaType: PostMediaType | null;
}): ResolvedMedia[] {
  if (post.mediaAssets?.length) {
    return post.mediaAssets.map((asset) => ({
      url: asset.url,
      publicId: asset.publicId,
      fileName: asset.fileName,
      role: asset.role,
      mediaType: post.mediaType ?? "image",
    }));
  }

  const urls = post.mediaUrls?.length ? post.mediaUrls : post.mediaUrl ? [post.mediaUrl] : [];
  return urls.map((url, index) => ({
    url,
    ...(index === 0 && post.mediaPublicId ? { publicId: post.mediaPublicId } : {}),
    ...(index === 0 && post.mediaFileName ? { fileName: post.mediaFileName } : {}),
    mediaType: post.mediaType ?? "image",
  }));
}

function planMedia(
  category: string,
  format: PostUploadFormat,
  files: Express.Multer.File[],
  manifest: PostMediaManifestEntry[] | undefined,
  existingMedia: ResolvedMedia[],
  allowExistingNonImageSingle = false
): PendingMedia[] {
  if (files.some((file) => getMediaType(file) === "document")) {
    throw ApiError.badRequest("Documents are only supported for Writing posts");
  }
  const specialCategory = isImageCategory(category);
  if (specialCategory && format === "single" && !allowExistingNonImageSingle) {
    if (files.some((file) => !IMAGE_MIME_TYPES.includes(file.mimetype))) {
      throw ApiError.badRequest("Design, Photography, and Drawing / Painting posts require image files");
    }
  }
  if (!supportsImageFormats(category) && format !== "single") {
    throw ApiError.badRequest("Before & After and Multiple Images formats are only available for Design, Photography, and Drawing / Painting");
  }

  let plan: PendingMedia[];
  if (manifest) {
    const referencedFileIndexes = new Set<number>();
    const usedExistingUrls = new Set<string>();
    plan = manifest.map((entry) => {
      if (entry.source === "upload") {
        if (entry.fileIndex >= files.length || referencedFileIndexes.has(entry.fileIndex)) {
          throw ApiError.badRequest("Media manifest contains an invalid or repeated file index");
        }
        referencedFileIndexes.add(entry.fileIndex);
        const file = files[entry.fileIndex];
        return {
          file,
          fileIndex: entry.fileIndex,
          role: entry.role,
          mediaType: getMediaType(file),
        };
      }

      const current = existingMedia.find((asset) => asset.url === entry.url);
      if (!current || usedExistingUrls.has(entry.url)) {
        throw ApiError.badRequest("Media manifest references an image that is not part of this post");
      }
      usedExistingUrls.add(entry.url);
      return {
        existing: current,
        role: entry.role ?? current.role,
        mediaType: current.mediaType,
      };
    });
    if (referencedFileIndexes.size !== files.length) {
      throw ApiError.badRequest("Every uploaded file must be included in the media manifest");
    }
  } else if (files.length) {
    if (files.length !== 1) {
      throw ApiError.badRequest("Multiple images require an ordered media manifest");
    }
    plan = [{ file: files[0], fileIndex: 0, mediaType: getMediaType(files[0]) }];
  } else {
    plan = existingMedia.map((asset) => ({
      existing: asset,
      role: asset.role,
      mediaType: asset.mediaType,
    }));
  }

  validateMediaPlan(category, format, plan, allowExistingNonImageSingle);
  return plan;
}

function validateMediaPlan(
  category: string,
  format: PostUploadFormat,
  plan: PendingMedia[],
  allowExistingNonImageSingle = false
): void {
  if (plan.some((item) => item.mediaType === "document")) {
    throw ApiError.badRequest("Documents are only supported for Writing posts");
  }
  const specialCategory = isImageCategory(category);
  if (format === "single" && plan.length !== 1) {
    throw ApiError.badRequest("Single Image format requires exactly one image or media file");
  }
  if (format === "before_after") {
    if (!supportsImageFormats(category)) {
      throw ApiError.badRequest("Before & After format is only available for Design, Photography, and Drawing / Painting");
    }
    if (
      plan.length !== 2 ||
      plan[0].mediaType !== "image" ||
      plan[1].mediaType !== "image" ||
      plan[0].role !== "before" ||
      plan[1].role !== "after"
    ) {
      throw ApiError.badRequest("Before & After format requires one Before image followed by one After image");
    }
  }
  if (format === "multiple") {
    if (!supportsImageFormats(category)) {
      throw ApiError.badRequest("Multiple Images format is only available for Design, Photography, and Drawing / Painting");
    }
    if (plan.length < 2 || plan.length > 6 || plan.some((item) => item.mediaType !== "image")) {
      throw ApiError.badRequest("Multiple Images format requires 2 to 6 images");
    }
  }
  if (
    specialCategory &&
    format === "single" &&
    !allowExistingNonImageSingle &&
    plan.some((item) => item.mediaType !== "image")
  ) {
    throw ApiError.badRequest("Single Image format requires exactly one image");
  }
  if (format !== "before_after" && plan.some((item) => item.role !== undefined)) {
    throw ApiError.badRequest("Before and After roles are only valid for Before & After posts");
  }
}

function combineUploadedMedia(
  plan: PendingMedia[],
  uploaded: UploadedMedia[]
): ResolvedMedia[] {
  return plan.map((item) => {
    if (item.existing) return { ...item.existing, role: item.role };
    if (item.fileIndex === undefined || !uploaded[item.fileIndex]) {
      throw new Error("Uploaded media could not be matched to the media manifest");
    }
    const asset = uploaded[item.fileIndex];
    return {
      url: asset.url,
      publicId: asset.publicId,
      fileName: asset.fileName,
      role: item.role,
      mediaType: asset.mediaType,
    };
  });
}

function mediaFields(assets: ResolvedMedia[]) {
  const primary = assets[0];
  return {
    mediaUrl: primary?.url ?? "",
    mediaUrls: assets.map((asset) => asset.url),
    mediaAssets: assets.map(({ url, publicId, fileName, role }) => ({
      url,
      ...(publicId ? { publicId } : {}),
      ...(fileName ? { fileName } : {}),
      ...(role ? { role } : {}),
    })),
    mediaPublicId: primary?.publicId,
    mediaFileName: primary?.fileName,
    mediaType: primary?.mediaType ?? null,
  };
}

async function cleanupUploadedMedia(assets: UploadedMedia[]): Promise<void> {
  await Promise.all(
    assets.map(async (asset) => {
      try {
        const result = await cloudinary.uploader.destroy(asset.publicId, {
          resource_type: getCloudinaryResourceType(asset.mediaType),
          invalidate: true,
        });
        if (result.result !== "ok" && result.result !== "not found") {
          console.error("Cloudinary did not clean up an unused post upload.");
        }
      } catch (error) {
        console.error("Could not clean up an unused Cloudinary post upload.", error);
      }
    })
  );
}

function deriveCloudinaryPublicId(mediaUrl: string, mediaType: PostMediaType | null): string | undefined {
  if (!env.CLOUDINARY_CLOUD_NAME || !mediaType) return undefined;
  try {
    const url = new URL(mediaUrl);
    const segments = url.pathname.split("/").filter(Boolean);
    const resourceType = getCloudinaryResourceType(mediaType);
    if (
      url.hostname !== "res.cloudinary.com" ||
      segments[0] !== env.CLOUDINARY_CLOUD_NAME ||
      segments[1] !== resourceType
    ) {
      return undefined;
    }

    const uploadIndex = segments.indexOf("upload");
    if (uploadIndex < 0) return undefined;
    const assetPath = segments.slice(uploadIndex + 1);
    if (!/^v\d+$/.test(assetPath[0] ?? "")) return undefined;
    assetPath.shift();
    const finalSegment = assetPath[assetPath.length - 1];
    if (!finalSegment) return undefined;
    if (mediaType !== "document") {
      assetPath[assetPath.length - 1] = finalSegment.replace(/\.[^.]+$/, "");
    }
    return assetPath.map((part) => decodeURIComponent(part)).join("/");
  } catch {
    return undefined;
  }
}

async function cleanupCloudinaryMedia(
  mediaUrl: string,
  mediaPublicId: string | undefined,
  mediaType: PostMediaType | null,
  excludedPostId: unknown
): Promise<boolean> {
  if (!mediaType && mediaPublicId) {
    console.error("Cloudinary media cleanup was skipped because its media type is unknown.");
    return false;
  }
  const publicId = mediaPublicId || deriveCloudinaryPublicId(mediaUrl, mediaType);
  if (!publicId) return true;
  if (!mediaType) return false;

  let sharedByAnotherPost;
  try {
    sharedByAnotherPost = await PostModel.exists({
      _id: { $ne: excludedPostId },
      $or: [
        { mediaUrl },
        { mediaUrls: mediaUrl },
        { mediaAssets: { $elemMatch: { url: mediaUrl } } },
        ...(mediaPublicId ? [{ mediaPublicId }] : []),
        ...(mediaPublicId
          ? [{ mediaAssets: { $elemMatch: { publicId: mediaPublicId } } }]
          : []),
      ],
    });
  } catch (error) {
    console.error("Could not verify whether Cloudinary media is shared; cleanup was skipped.", error);
    return false;
  }
  if (sharedByAnotherPost) return true;

  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    console.error("Cloudinary media cleanup could not run because credentials are not configured.");
    return false;
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: getCloudinaryResourceType(mediaType),
      invalidate: true,
    });
    if (result.result === "ok" || result.result === "not found") return true;
    console.error("Cloudinary media cleanup returned an unexpected result.");
    return false;
  } catch (error) {
    console.error("Cloudinary media cleanup failed.", error);
    return false;
  }
}

function validatePostId(postId: string): void {
  if (!/^[a-f\d]{24}$/i.test(postId)) {
    throw ApiError.badRequest("Invalid post ID");
  }
}

async function getOwnedPost(userId: string, postId: string) {
  validatePostId(postId);
  const post = await PostModel.findById(postId);
  if (!post) throw ApiError.notFound("Post not found");
  if (String(post.author) !== userId) throw ApiError.forbidden("You can only manage your own posts");
  if (post.isShowcase || post.isDemo) throw ApiError.forbidden("Demo posts cannot be changed");
  return post;
}

export const postService = {
  async createPost(userId: string, data: CreatePostInput, files: Express.Multer.File[]) {
    const category = data.category ?? "other";
    if (category === "writing") {
      return createWritingPost(userId, data, files);
    }
    const { mediaManifest, uploadFormat, ...postData } = data;
    if (isImageCategory(category) && !uploadFormat) {
      throw ApiError.badRequest("Choose an upload format for Design, Photography, and Drawing / Painting posts");
    }
    const format = uploadFormat ?? "single";
    const plan = planMedia(category, format, files, mediaManifest, []);
    const uploaded = await uploadPostMediaFiles(files);
    const assets = combineUploadedMedia(plan, uploaded);
    let post;
    try {
      post = await PostModel.create({
        author: userId,
        ...postData,
        uploadFormat: format,
        ...mediaFields(assets),
        hashtags: data.hashtags ?? [],
        tags: data.hashtags ?? [],
      });
    } catch (error) {
      await cleanupUploadedMedia(uploaded);
      throw error;
    }
    await post.populate("author", "username displayName avatarUrl");
    return post;
  },

  async getFeed(page = 1, limit = 20, userId?: string) {
    await ensureDemoContent();
    const baseFilter = { isPublished: true, isShowcase: { $ne: true } };
    const followedIds = userId
      ? await FollowModel.find({ follower: userId }).distinct("following")
      : [];
    const followedFilter = { ...baseFilter, author: { $in: followedIds } };
    const otherFilter = followedIds.length
      ? { ...baseFilter, author: { $nin: followedIds } }
      : baseFilter;

    const [followedTotal, otherTotal] = await Promise.all([
      followedIds.length ? PostModel.countDocuments(followedFilter) : Promise.resolve(0),
      PostModel.countDocuments(otherFilter),
    ]);

    const offset = (page - 1) * limit;
    const followedPosts =
      followedIds.length && offset < followedTotal
        ? await PostModel.find(followedFilter)
            .sort({ createdAt: -1, _id: -1 })
            .skip(offset)
            .limit(Math.min(limit, followedTotal - offset))
            .populate("author", "username displayName avatarUrl")
        : [];
    const otherSkip = Math.max(0, offset - followedTotal);
    const remaining = limit - followedPosts.length;
    const otherPosts =
      remaining > 0
        ? await PostModel.find(otherFilter)
            .sort({ createdAt: -1, _id: -1 })
            .skip(otherSkip)
            .limit(remaining)
            .populate("author", "username displayName avatarUrl")
        : [];

    return {
      posts: [...followedPosts, ...otherPosts],
      total: followedTotal + otherTotal,
      page,
      limit,
    };
  },

  async getMyPosts(userId: string, page = 1, limit = 20) {
    const filter = {
      author: userId,
      isShowcase: { $ne: true },
      isDemo: { $ne: true },
    };
    const [posts, total] = await Promise.all([
      PostModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("author", "username displayName avatarUrl"),
      PostModel.countDocuments(filter),
    ]);
    return { posts, total, page, limit };
  },

  async getCreatorPosts(userId: string, page = 1, limit = 20) {
    await ensureDemoContent();
    const filter = { author: userId, isPublished: true };
    const [posts, total] = await Promise.all([
      PostModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("author", "username displayName avatarUrl bio interests skills"),
      PostModel.countDocuments(filter),
    ]);
    return { posts, total, page, limit };
  },

  async getPost(postId: string) {
    validatePostId(postId);
    const post = await PostModel.findById(postId).populate(
      "author",
      "username displayName avatarUrl"
    );
    if (!post) throw ApiError.notFound("Post not found");
    return post;
  },

  async updatePost(
    userId: string,
    postId: string,
    data: UpdatePostInput,
    files: Express.Multer.File[]
  ) {
    const post = await getOwnedPost(userId, postId);
    const previousMedia = getExistingMedia(post);
    const category = data.category ?? post.category;
    const preservingWritingContent =
      post.category === "writing" && category === "writing";
    if (category === "writing" && !preservingWritingContent) {
      throw ApiError.badRequest("Use the Writing upload options when creating a Writing post");
    }
    if (preservingWritingContent && (files.length > 0 || data.mediaManifest !== undefined)) {
      throw ApiError.badRequest("Writing media is preserved with its selected Writing format");
    }

    const format = preservingWritingContent
      ? post.uploadFormat
      : data.uploadFormat ?? post.uploadFormat ?? "single";
    const allowExistingNonImageSingle =
      category === post.category &&
      format === "single" &&
      post.mediaType !== null &&
      post.mediaType !== "image";
    const plan = preservingWritingContent
      ? []
      : planMedia(
          category,
          format,
          files,
          data.mediaManifest,
          previousMedia,
          allowExistingNonImageSingle
        );
    const uploaded = preservingWritingContent ? [] : await uploadPostMediaFiles(files);
    const nextMedia = preservingWritingContent
      ? previousMedia
      : combineUploadedMedia(plan, uploaded);

    if (data.title !== undefined) post.title = data.title;
    if (data.description !== undefined) post.description = data.description;
    if (data.category !== undefined) {
      post.category = data.category;
      if (post.category !== "writing") {
        post.writingFormat = undefined;
        post.writingType = undefined;
        post.contentText = undefined;
        post.writingDesign = undefined;
      }
    }
    if (!preservingWritingContent) post.uploadFormat = format;
    if (data.hashtags !== undefined) {
      post.hashtags = data.hashtags;
      post.tags = data.hashtags;
    }

    if (!preservingWritingContent && (data.mediaManifest !== undefined || files.length > 0)) {
      Object.assign(post, mediaFields(nextMedia));
    }

    try {
      await post.save();
    } catch (error) {
      await cleanupUploadedMedia(uploaded);
      throw error;
    }

    const retainedUrls = new Set(nextMedia.map((asset) => asset.url));
    const removedMedia = previousMedia.filter((asset) => !retainedUrls.has(asset.url));
    const cleanupResults = await Promise.all(
      removedMedia.map((asset) =>
        cleanupCloudinaryMedia(asset.url, asset.publicId, asset.mediaType, post._id)
      )
    );
    const mediaCleanupFailed = cleanupResults.some((result) => !result);
    await post.populate("author", "username displayName avatarUrl");
    return { post, mediaCleanupFailed };
  },

  async deletePost(userId: string, postId: string) {
    const post = await getOwnedPost(userId, postId);
    const media = getExistingMedia(post);
    await post.deleteOne();
    const cleanupResults = await Promise.all(
      media.map((asset) =>
        cleanupCloudinaryMedia(asset.url, asset.publicId, asset.mediaType, post._id)
      )
    );
    const mediaCleanupFailed = cleanupResults.some((result) => !result);
    return { postId: String(post._id), mediaCleanupFailed };
  },
};
