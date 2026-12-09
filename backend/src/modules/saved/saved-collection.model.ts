import mongoose, { Schema } from "mongoose";

export interface ISavedCollection {
  owner: mongoose.Types.ObjectId;
  name: string;
  normalizedName: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const savedCollectionSchema = new Schema<ISavedCollection>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    normalizedName: { type: String, required: true, trim: true, lowercase: true },
    isDefault: { type: Boolean, default: false, required: true },
  },
  { timestamps: true, versionKey: false }
);

savedCollectionSchema.index({ owner: 1, normalizedName: 1 }, { unique: true });
savedCollectionSchema.index(
  { owner: 1, isDefault: 1 },
  { unique: true, partialFilterExpression: { isDefault: true } }
);

export const SavedCollectionModel = mongoose.model<ISavedCollection>(
  "SavedCollection",
  savedCollectionSchema
);
