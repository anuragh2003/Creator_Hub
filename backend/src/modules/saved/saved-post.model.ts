import mongoose, { Schema } from "mongoose";

export interface ISavedPost {
  owner: mongoose.Types.ObjectId;
  post: mongoose.Types.ObjectId;
  collections: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const savedPostSchema = new Schema<ISavedPost>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    collections: [{ type: Schema.Types.ObjectId, ref: "SavedCollection" }],
  },
  { timestamps: true, versionKey: false }
);

savedPostSchema.index({ owner: 1, post: 1 }, { unique: true });
savedPostSchema.index({ owner: 1, collections: 1, createdAt: -1 });

export const SavedPostModel = mongoose.model<ISavedPost>("SavedPost", savedPostSchema);
