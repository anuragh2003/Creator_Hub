import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { UserModel } from "../users/user.model.js";
import type { RegisterInput, LoginInput } from "./auth.validation.js";

const SALT_ROUNDS = 12;

export const authService = {
  async register(data: RegisterInput) {
    const { username, password, displayName } = data;
    const email = data.email.trim().toLowerCase();

    const existing = await UserModel.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      throw ApiError.conflict("A user with this email or username already exists");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await UserModel.create({
      username,
      email,
      passwordHash,
      displayName: displayName ?? username,
    });

    const token = jwt.sign(
      { userId: user._id.toString(), email: user.email, role: user.role },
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
    const email = data.email.trim().toLowerCase();

    const user = await UserModel.findOne({ email }).select("+passwordHash");
    if (!user) throw ApiError.unauthorized("Invalid email or password");

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw ApiError.unauthorized("Invalid email or password");

    const token = jwt.sign(
      { userId: user._id.toString(), email: user.email, role: user.role },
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
