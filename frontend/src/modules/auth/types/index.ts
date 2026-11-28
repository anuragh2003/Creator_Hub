export interface AuthUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
}

export interface UserProfile {
  _id: string;
  username: string;
  email: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  portfolioUrl: string;
  skills: string[];
  interests: string[];
  location: string;
  socialLinks: Record<string, string>;
  isPrivate: boolean;
  role: "user" | "admin";
  isVerified?: boolean;
  followersCount?: number;
  followingCount?: number;
  createdAt: string;
  updatedAt: string;
}
