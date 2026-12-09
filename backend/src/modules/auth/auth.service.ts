import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { UserModel } from "../users/user.model.js";
import type { RegisterInput, LoginInput } from "./auth.validation.js";

const SALT_ROUNDS = 12;

function isDuplicateKeyError(
  error: unknown
): error is { code: 11000; keyPattern?: unknown; keyValue?: unknown; message?: unknown } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function getDuplicateKeyField(error: unknown): string | undefined {
  if (!isDuplicateKeyError(error)) return undefined;

  for (const value of [error.keyPattern, error.keyValue]) {
    if (typeof value !== "object" || value === null) continue;
    if ("email" in value) return "email";
    if ("username" in value) return "username";
  }

  const message = typeof error.message === "string" ? error.message : "";
  if (message.includes("email_1")) return "email";
  if (message.includes("username_1")) return "username";
  return undefined;
}

function throwRegistrationConflict(field: string): never {
  if (field === "email") {
    throw ApiError.conflict("You are already registered. Please sign in.");
  }
  throw ApiError.conflict("That username is already taken. Please choose another.");
}

export const authService = {
  async register(data: RegisterInput) {
    const { username, password, displayName } = data;
    const email = data.email.trim().toLowerCase();

    // Wait for the database's unique indexes before relying on them to prevent signup races.
    await UserModel.init();
    const existing = await UserModel.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      throwRegistrationConflict(existing.email === email ? "email" : "username");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await UserModel.create({
      username,
      email,
      passwordHash,
      displayName: displayName ?? username,
    }).catch((error: unknown) => {
      const duplicateField = getDuplicateKeyField(error);
      if (duplicateField) throwRegistrationConflict(duplicateField);
      throw error;
    });

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        jti: crypto.randomUUID(),
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"] }
    );

    return {
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
      },
      token,
    };
  },

  async login(data: LoginInput) {
    const { password } = data;
    const identifier = data.email.trim();
    const lookup = identifier.includes("@")
      ? { email: identifier.toLowerCase() }
      : { username: identifier };

    const user = await UserModel.findOne(lookup).select("+passwordHash");
    if (!user) throw ApiError.notFound("No account found. Please sign up.");

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw ApiError.unauthorized("Invalid email or password.");

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        jti: crypto.randomUUID(),
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"] }
    );

    return {
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
      },
      token,
    };
  },

  async forgotPassword(email: string): Promise<void> {
    const user = await UserModel.findOne({ email: email.toLowerCase(), isActive: true });
    if (!user) return;

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.resetPasswordToken = resetTokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
      console.warn("Password reset requested, but SMTP credentials are not configured");
      if (env.NODE_ENV === "development") {
        console.info(`Development reset token for ${email}: ${resetToken}`);
      }
      return;
    }

    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
    const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;

    await transporter.sendMail({
      from: env.SMTP_FROM || env.SMTP_USER,
      to: email,
      subject: "Reset your Creators Hub password",
      text: `Reset your password within 30 minutes: ${resetUrl}`,
      html: `<p>Reset your password within 30 minutes.</p><p><a href="${resetUrl}">Reset password</a></p>`,
    });
  },

  async resetPassword(resetToken: string, password: string): Promise<void> {
    const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");
    const user = await UserModel.findOne({
      resetPasswordToken: resetTokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires");

    if (!user) throw ApiError.badRequest("Reset token is invalid or has expired");

    user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
  },

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await UserModel.findById(userId).select("+passwordHash");
    if (!user) throw ApiError.notFound("User not found");

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) throw ApiError.unauthorized("Current password is incorrect");

    user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await user.save();
  },
};
