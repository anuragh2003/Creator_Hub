import mongoose, { Schema } from "mongoose";

export interface IUser {
  _id: mongoose.Types.ObjectId;
  username: string;
  email: string;
  passwordHash: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  portfolioUrl: string;
  skills: string[];
  interests: string[];
  location: string;
  socialLinks: {
    website?: string;
    twitter?: string;
    instagram?: string;
    behance?: string;
    dribbble?: string;
    linkedin?: string;
    youtube?: string;
    github?: string;
  };
  isPrivate: boolean;
  role: "user" | "admin";
  followersCount: number;
  followingCount: number;
  isVerified: boolean;
  isActive: boolean;
  demoKey?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-zA-Z0-9_]+$/,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    displayName: { type: String, required: true, trim: true, maxlength: 60 },
    bio: { type: String, default: "", maxlength: 500 },
    avatarUrl: { type: String, default: "" },
    portfolioUrl: { type: String, default: "" },
    skills: [{ type: String, trim: true }],
    interests: [{ type: String, trim: true, maxlength: 50 }],
    location: { type: String, default: "", trim: true, maxlength: 120 },
    socialLinks: {
      website: { type: String, default: "" },
      twitter: { type: String, default: "" },
      instagram: { type: String, default: "" },
      behance: { type: String, default: "" },
      dribbble: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      youtube: { type: String, default: "" },
      github: { type: String, default: "" },
    },
    isPrivate: { type: Boolean, default: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    demoKey: { type: String, trim: true, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true, versionKey: false }
);

userSchema.index(
  { demoKey: 1 },
  { unique: true, partialFilterExpression: { demoKey: { $type: "string" } } }
);

export const UserModel = mongoose.model<IUser>("User", userSchema);
