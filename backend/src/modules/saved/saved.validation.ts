import { z } from "zod";

const collectionNameSchema = z.string().trim().min(1, "Collection name is required").max(60);
const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const savePostSchema = z
  .object({
    collectionIds: z.array(objectIdSchema).max(20).optional(),
  })
  .strict();

export const createCollectionSchema = z
  .object({ name: collectionNameSchema })
  .strict();

export const renameCollectionSchema = createCollectionSchema;
