import { UserModel } from "./user.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { cloudinary } from "../../config/cloudinary.js";
import { env } from "../../config/env.js";
import type { UpdateProfileInput } from "./user.validation.js";
import mongoose from "mongoose";

interface ProfileRequester {
  userId: string;
  role?: "user" | "admin";
}

export const userService = {
  async getProfile(identifier: string, requester?: ProfileRequester) {
    const query = mongoose.Types.ObjectId.isValid(identifier)
      ? { $or: [{ _id: identifier }, { username: identifier }] }
      : { username: identifier };
    const user = await UserModel.findOne({ ...query, isActive: true }).select(
      "-passwordHash -resetPasswordToken -resetPasswordExpires"
    );
    if (!user) throw ApiError.notFound("User not found");

    const isOwner = requester?.userId === user._id.toString();
    const isAdmin = requester?.role === "admin";
    if (user.isPrivate && !isOwner && !isAdmin) {
      throw ApiError.forbidden("This profile is private");
    }
    return user;
  },

  async updateProfile(userId: string, data: UpdateProfileInput) {
    if (data.username) {
      const duplicate = await UserModel.findOne({
        username: data.username,
        _id: { $ne: userId },
      });
      if (duplicate) throw ApiError.conflict("Username is already taken");
    }

    const user = await UserModel.findByIdAndUpdate(
      userId,
      { $set: data },
      { new: true, runValidators: true }
    ).select("-passwordHash -resetPasswordToken -resetPasswordExpires");
    if (!user) throw ApiError.notFound("User not found");
    return user;
  },

  async uploadAvatar(userId: string, file: Express.Multer.File) {
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      throw ApiError.badRequest("Profile picture uploads require Cloudinary configuration");
    }

    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: "creators-hub/avatars", resource_type: "image", transformation: [{ width: 800, height: 800, crop: "limit" }] },
        (error, uploaded) => {
          if (error || !uploaded) return reject(error ?? new Error("Upload failed"));
          resolve({ secure_url: uploaded.secure_url });
        }
      );
      stream.end(file.buffer);
    });

    const user = await UserModel.findByIdAndUpdate(
      userId,
      { $set: { avatarUrl: result.secure_url } },
      { new: true, runValidators: true }
    ).select("-passwordHash -resetPasswordToken -resetPasswordExpires");
    if (!user) throw ApiError.notFound("User not found");
    return user;
  },
};
