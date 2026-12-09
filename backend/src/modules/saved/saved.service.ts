import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { PostModel } from "../posts/post.model.js";
import type { IPost } from "../posts/post.model.js";
import { SavedCollectionModel } from "./saved-collection.model.js";
import { SavedPostModel } from "./saved-post.model.js";

const DEFAULT_COLLECTION_NAME = "All Saved";

function isDuplicateKeyError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: unknown }).code === 11000
  );
}

function parseObjectId(value: string, label: string): mongoose.Types.ObjectId {
  if (!/^[a-f\d]{24}$/i.test(value)) throw ApiError.badRequest(`Invalid ${label}`);
  return new mongoose.Types.ObjectId(value);
}

function normalizeCollectionName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

async function ensureDefaultCollection(owner: string) {
  const ownerId = parseObjectId(owner, "user ID");
  let collection = await SavedCollectionModel.findOne({ owner: ownerId, isDefault: true });
  if (collection) return collection;

  try {
    collection = await SavedCollectionModel.create({
      owner: ownerId,
      name: DEFAULT_COLLECTION_NAME,
      normalizedName: normalizeCollectionName(DEFAULT_COLLECTION_NAME),
      isDefault: true,
    });
    return collection;
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const existing = await SavedCollectionModel.findOne({ owner: ownerId, isDefault: true });
    if (!existing) throw error;
    return existing;
  }
}

async function removeOrphanedSaves(owner: string): Promise<void> {
  const ownerId = parseObjectId(owner, "user ID");
  const entries = await SavedPostModel.find({ owner: ownerId }).select("_id post").lean();
  if (entries.length === 0) return;

  const existingPostIds = await PostModel.find({
    _id: { $in: entries.map((entry) => entry.post) },
  }).distinct("_id");
  const existing = new Set(existingPostIds.map(String));
  const orphanedIds = entries
    .filter((entry) => !existing.has(String(entry.post)))
    .map((entry) => entry._id);

  if (orphanedIds.length) {
    await SavedPostModel.deleteMany({ owner: ownerId, _id: { $in: orphanedIds } });
  }
}

async function getOwnedCollection(owner: string, collectionId: string) {
  const ownerId = parseObjectId(owner, "user ID");
  const id = parseObjectId(collectionId, "collection ID");
  const collection = await SavedCollectionModel.findById(id);
  if (!collection) throw ApiError.notFound("Collection not found");
  if (String(collection.owner) !== String(ownerId)) {
    throw ApiError.forbidden("You can only manage your own collections");
  }
  return collection;
}

async function getCollectionPosts(
  owner: string,
  collectionId: mongoose.Types.ObjectId,
  page: number,
  limit: number
) {
  const ownerId = parseObjectId(owner, "user ID");
  const entries = await SavedPostModel.find({
    owner: ownerId,
    collections: collectionId,
  })
    .sort({ createdAt: -1, _id: -1 })
    .populate<{ post: IPost | null }>({
      path: "post",
      populate: { path: "author", select: "username displayName avatarUrl" },
    });
  const allPosts = entries.flatMap((entry) => (entry.post ? [entry.post] : []));
  const offset = (page - 1) * limit;
  return {
    posts: allPosts.slice(offset, offset + limit),
    total: allPosts.length,
    page,
    limit,
  };
}

export const savedService = {
  async getSavedPostIds(owner: string) {
    await ensureDefaultCollection(owner);
    await removeOrphanedSaves(owner);
    const postIds = await SavedPostModel.find({ owner }).distinct("post");
    return postIds.map(String);
  },

  async getSavedStatus(owner: string, postId: string) {
    const ownerId = parseObjectId(owner, "user ID");
    const originalPostId = parseObjectId(postId, "post ID");
    await removeOrphanedSaves(owner);
    const saved = await SavedPostModel.findOne({ owner: ownerId, post: originalPostId });
    if (!saved) return { saved: false, collectionIds: [] as string[] };

    const collections = await SavedCollectionModel.find({
      owner: ownerId,
      isDefault: false,
      _id: { $in: saved.collections },
    }).select("_id");
    return {
      saved: true,
      collectionIds: collections.map((collection) => String(collection._id)),
    };
  },

  async getSavedPosts(owner: string, page: number, limit: number) {
    const defaultCollection = await ensureDefaultCollection(owner);
    await removeOrphanedSaves(owner);
    return getCollectionPosts(owner, defaultCollection._id, page, limit);
  },

  async getCollections(owner: string) {
    await ensureDefaultCollection(owner);
    await removeOrphanedSaves(owner);
    const ownerId = parseObjectId(owner, "user ID");
    const collections = await SavedCollectionModel.find({ owner: ownerId }).sort({
      isDefault: -1,
      createdAt: 1,
    });

    return Promise.all(
      collections.map(async (collection) => {
        const [postCount, latestEntry] = await Promise.all([
          SavedPostModel.countDocuments({ owner: ownerId, collections: collection._id }),
          SavedPostModel.findOne({ owner: ownerId, collections: collection._id })
            .sort({ createdAt: -1 })
            .select("post"),
        ]);
        const thumbnailPost = latestEntry
          ? await PostModel.findById(latestEntry.post).select(
              "mediaUrl mediaUrls mediaAssets mediaType"
            )
          : null;
        const thumbnailUrl =
          thumbnailPost?.mediaUrl ||
          thumbnailPost?.mediaUrls?.[0] ||
          thumbnailPost?.mediaAssets?.[0]?.url ||
          "";

        return {
          _id: String(collection._id),
          name: collection.name,
          isDefault: collection.isDefault,
          postCount,
          thumbnailUrl,
          thumbnailMediaType: thumbnailPost?.mediaType ?? null,
        };
      })
    );
  },

  async getCollectionPostsById(
    owner: string,
    collectionId: string,
    page: number,
    limit: number
  ) {
    const collection = await getOwnedCollection(owner, collectionId);
    await removeOrphanedSaves(owner);
    return getCollectionPosts(owner, collection._id, page, limit);
  },

  async savePost(owner: string, postId: string, collectionIds: string[] = []) {
    const ownerId = parseObjectId(owner, "user ID");
    const originalPostId = parseObjectId(postId, "post ID");
    const postExists = await PostModel.exists({ _id: originalPostId, isPublished: true });
    if (!postExists) throw ApiError.notFound("Post not found");

    const defaultCollection = await ensureDefaultCollection(owner);
    const requestedIds = [...new Set(collectionIds)].map((id) =>
      parseObjectId(id, "collection ID")
    );
    const requestedCollections = requestedIds.length
      ? await SavedCollectionModel.find({ _id: { $in: requestedIds } }).select(
          "_id owner isDefault"
        )
      : [];
    if (requestedCollections.length !== requestedIds.length) {
      throw ApiError.badRequest("One or more collections are unavailable");
    }
    if (requestedCollections.some((collection) => String(collection.owner) !== String(ownerId))) {
      throw ApiError.forbidden("You can only add posts to your own collections");
    }
    if (requestedCollections.some((collection) => collection.isDefault)) {
      throw ApiError.badRequest("Posts are automatically saved to All Saved");
    }

    let savedPost;
    try {
      savedPost = await SavedPostModel.findOneAndUpdate(
        { owner: ownerId, post: originalPostId },
        { $setOnInsert: { owner: ownerId, post: originalPostId } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      savedPost = await SavedPostModel.findOne({ owner: ownerId, post: originalPostId });
      if (!savedPost) throw error;
    }
    if (!savedPost) throw new Error("Saved post could not be created");

    const memberships = [defaultCollection._id, ...requestedCollections.map((item) => item._id)];
    await SavedPostModel.updateOne(
      { _id: savedPost._id, owner: ownerId },
      { $addToSet: { collections: { $each: memberships } } }
    );
    const updated = await SavedPostModel.findById(savedPost._id).select("collections");
    return {
      saved: true,
      collectionIds: (updated?.collections ?? []).map(String),
    };
  },

  async unsavePost(owner: string, postId: string) {
    const ownerId = parseObjectId(owner, "user ID");
    const originalPostId = parseObjectId(postId, "post ID");
    await SavedPostModel.deleteOne({ owner: ownerId, post: originalPostId });
    return { saved: false };
  },

  async createCollection(owner: string, name: string) {
    await ensureDefaultCollection(owner);
    const ownerId = parseObjectId(owner, "user ID");
    const normalizedName = normalizeCollectionName(name);
    try {
      return await SavedCollectionModel.create({
        owner: ownerId,
        name: name.trim().replace(/\s+/g, " "),
        normalizedName,
        isDefault: false,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw ApiError.conflict("A collection with this name already exists");
      }
      throw error;
    }
  },

  async renameCollection(owner: string, collectionId: string, name: string) {
    const collection = await getOwnedCollection(owner, collectionId);
    if (collection.isDefault) throw ApiError.forbidden("All Saved cannot be renamed");

    collection.name = name.trim().replace(/\s+/g, " ");
    collection.normalizedName = normalizeCollectionName(name);
    try {
      await collection.save();
      return collection;
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw ApiError.conflict("A collection with this name already exists");
      }
      throw error;
    }
  },

  async deleteCollection(owner: string, collectionId: string) {
    const ownerId = parseObjectId(owner, "user ID");
    const collection = await getOwnedCollection(owner, collectionId);
    if (collection.isDefault) throw ApiError.forbidden("All Saved cannot be deleted");

    await collection.deleteOne();
    await SavedPostModel.updateMany(
      { owner: ownerId, collections: collection._id },
      { $pull: { collections: collection._id } }
    );
    return { collectionId: String(collection._id) };
  },

  async addPostToCollection(owner: string, collectionId: string, postId: string) {
    const ownerId = parseObjectId(owner, "user ID");
    const originalPostId = parseObjectId(postId, "post ID");
    const collection = await getOwnedCollection(owner, collectionId);
    const savedPost = await SavedPostModel.findOne({
      owner: ownerId,
      post: originalPostId,
    });
    if (!savedPost) throw ApiError.badRequest("Save this post before adding it to a collection");

    await SavedPostModel.updateOne(
      { _id: savedPost._id },
      { $addToSet: { collections: collection._id } }
    );
    return { added: true, collectionId: String(collection._id) };
  },

  async removePostFromCollection(owner: string, collectionId: string, postId: string) {
    const ownerId = parseObjectId(owner, "user ID");
    const originalPostId = parseObjectId(postId, "post ID");
    const collection = await getOwnedCollection(owner, collectionId);
    if (collection.isDefault) {
      throw ApiError.badRequest("Use unsave to remove a post from All Saved");
    }

    await SavedPostModel.updateOne(
      { owner: ownerId, post: originalPostId },
      { $pull: { collections: collection._id } }
    );
    return { removed: true, collectionId: String(collection._id) };
  },
};
