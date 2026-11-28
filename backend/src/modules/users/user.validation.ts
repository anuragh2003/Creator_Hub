import { z } from "zod";

const optionalUrl = z
  .string()
  .max(500)
  .refine((value) => value === "" || z.string().url().safeParse(value).success, {
    message: "Must be a valid URL",
  });

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores")
    .optional(),
  displayName: z.string().trim().min(1).max(60).optional(),
  bio: z.string().trim().max(500).optional(),
  avatarUrl: z.string().url().or(z.literal("")).optional(),
  portfolioUrl: z.string().url().or(z.literal("")).optional(),
  skills: z.array(z.string().trim().min(1).max(50)).max(100).optional(),
  interests: z.array(z.string().trim().min(1).max(50)).max(100).optional(),
  location: z.string().trim().max(120).optional(),
  socialLinks: z
    .object({
      website: optionalUrl.optional(),
      twitter: optionalUrl.optional(),
      instagram: optionalUrl.optional(),
      behance: optionalUrl.optional(),
      dribbble: optionalUrl.optional(),
      linkedin: optionalUrl.optional(),
      youtube: optionalUrl.optional(),
      github: optionalUrl.optional(),
    })
    .strict()
    .optional(),
  isPrivate: z.boolean().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
