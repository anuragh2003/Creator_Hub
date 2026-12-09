import { useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  ExternalLink,
  Globe2,
  LockKeyhole,
  MapPin,
  UserRound,
} from "lucide-react";
import { authApi, userApi } from "../services";
import type { UserProfile } from "../types";
import { useAuth } from "../context/AuthContext";
import MagicCard from "../../../components/common/MagicCard";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import Loader from "../../../components/common/Loader";
import PostGalleryCard from "../../posts/components/PostGalleryCard";

const socialLabels: Record<string, string> = {
  website: "Website",
  twitter: "Twitter / X",
  instagram: "Instagram",
  behance: "Behance",
  dribbble: "Dribbble",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  github: "GitHub",
};

function formatMemberSince(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(date);
}

export default function Profile() {
  const { username } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const isOwner = !username || currentUser?.username === profile?.username;
  const skills = profile?.skills ?? [];
  const interests = profile?.interests ?? [];
  const socialLinks = profile?.socialLinks ?? {};
  const links = Object.entries(socialLinks).filter(([, url]) => Boolean(url));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setProfile(null);

    const request = username ? userApi.getProfile(username) : authApi.getMe();
    request
      .then((response) => {
        if (!active) return;
        const nextProfile = username
          ? response.data.data as UserProfile
          : (response.data as { data: { user: UserProfile } }).data.user;
        setProfile(nextProfile);
      })
      .catch(() => {
        if (active) setError("This creator's profile couldn't be loaded. It may be private or unavailable.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [username]);

  const creatorPostsQuery = useInfiniteQuery({
    queryKey: ["creator-posts", profile?._id ?? "unavailable"],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      if (!profile) throw new Error("Creator profile is unavailable");
      const response = await userApi.getCreatorPosts(profile._id, pageParam);
      return response.data;
    },
    enabled: Boolean(profile) && !loading && !error && !isOwner,
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages ? lastPage.meta.page + 1 : undefined,
    retry: 1,
  });
  const creatorPosts = creatorPostsQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const totalCreatorPosts = creatorPostsQuery.data?.pages[0]?.meta.total ?? 0;

  if (loading) {
    return (
      <div className="creator-profile">
        <div className="profile-message" role="status">Gathering the good things…</div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="creator-profile">
        <div className="profile-message is-error" role="alert">{error || "Profile unavailable."}</div>
      </div>
    );
  }

  return (
    <>
    <article className="creator-profile">
      <div className="profile-topline">
        <div>
          <span className="profile-eyebrow">{isOwner ? "Your little corner of the internet" : "A creator's corner"}</span>
          <p>Every practice has a point of view. Here's theirs.</p>
        </div>
      </div>

      <div className="profile-cover" role="img" aria-label="Abstract peach, purple and lime profile cover artwork">
        <span className="profile-cover-note">A work in progress, always</span>
      </div>

      <div className="profile-paper">
        <header className="profile-identity">
          <div className="profile-avatar">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={`${profile.displayName}'s profile`} loading="lazy" />
            ) : (
              <UserRound size={42} strokeWidth={1.4} aria-hidden="true" />
            )}
          </div>
          <div className="profile-identity-copy">
            <h1>{profile.displayName}</h1>
            <p className="profile-handle">@{profile.username}</p>
            {profile.isVerified && (
              <span className="profile-verified"><BadgeCheck size={15} /> Verified creator</span>
            )}
            {profile.isPrivate && (
              <span className="profile-private-label"><LockKeyhole size={13} /> Private studio</span>
            )}
          </div>
          {isOwner && (
            <Link className="profile-edit-link" to="/profile/edit">
              <span className="desktop-edit-label">Edit profile</span>
              <span className="mobile-edit-label">Edit</span>
              <ArrowUpRight size={15} />
            </Link>
          )}
        </header>

        {(profile.followersCount !== undefined || profile.followingCount !== undefined) && (
          <div className="profile-community-stats" aria-label="Creator connections">
            {profile.followersCount !== undefined && (
              <span><strong>{profile.followersCount.toLocaleString()}</strong> followers</span>
            )}
            {profile.followingCount !== undefined && (
              <span><strong>{profile.followingCount.toLocaleString()}</strong> following</span>
            )}
          </div>
        )}

        <div className="profile-body">
          <div>
            <section className="profile-section">
              <h2>A note about me</h2>
              {profile.bio ? (
                <p className="profile-bio">{profile.bio}</p>
              ) : (
                <p className="profile-empty">
                  {isOwner ? "Your story starts here. Add a little note about the things you love to make." : "This creator hasn't added a bio just yet."}
                </p>
              )}
            </section>

            <section className="profile-section">
              <h2>Things I make</h2>
              {skills.length ? (
                <div className="profile-chip-list">
                  {skills.map((skill) => <span key={skill} className="profile-chip">{skill}</span>)}
                </div>
              ) : (
                <p className="profile-empty">No skills added yet.</p>
              )}
            </section>

            <section className="profile-section">
              <h2>Things I love</h2>
              {interests.length ? (
                <div className="profile-chip-list">
                  {interests.map((interest) => <span key={interest} className="profile-chip">{interest}</span>)}
                </div>
              ) : (
                <p className="profile-empty">No interests added yet.</p>
              )}
            </section>
          </div>

          <aside>
            {isOwner && (
              <section className="profile-section">
                <Link
                  to="/saved"
                  className="flex min-h-20 items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-wash)]"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--brand-wash)] text-[var(--brand)]">
                    <Bookmark size={20} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block text-sm text-[var(--ink)]">Saved Posts</strong>
                    <small className="mt-1 block text-xs text-[var(--muted)]">
                      Your saved posts and collections
                    </small>
                  </span>
                  <ArrowRight size={18} className="shrink-0 text-[var(--muted)]" aria-hidden="true" />
                </Link>
              </section>
            )}

            <section className="profile-section">
              <h2>A little more</h2>
              <div className="profile-link-list">
                {profile.location && (
                  <span className="profile-link"><MapPin size={16} />{profile.location}</span>
                )}
                {profile.createdAt && (
                  <span className="profile-link"><CalendarDays size={16} />Around since {formatMemberSince(profile.createdAt)}</span>
                )}
              </div>
              {profile.portfolioUrl && (
                <MagicCard className="profile-portfolio-card">
                  <a href={profile.portfolioUrl} target="_blank" rel="noreferrer">
                    <span className="portfolio-card-icon"><Globe2 size={18} /></span>
                    <span className="portfolio-card-copy">
                      <strong>Visit my portfolio</strong>
                      <small>A closer look at my work</small>
                    </span>
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                </MagicCard>
              )}
            </section>

            {links.length > 0 && (
              <section className="profile-section">
                <h2>Find me elsewhere</h2>
                <div className="profile-link-list">
                  {links.map(([platform, url]) => (
                    <a
                      key={platform}
                      className="profile-link"
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ArrowUpRight size={15} />
                      {socialLabels[platform] ?? platform}
                      <ExternalLink size={11} />
                    </a>
                  ))}
                </div>
              </section>
            )}

            {!profile.location && !profile.portfolioUrl && !profile.createdAt && links.length === 0 && (
              <section className="profile-section">
                <h2>A little more</h2>
                <p className="profile-empty">More about this creator will find its way here soon.</p>
              </section>
            )}
          </aside>
        </div>
      </div>
    </article>
    {!isOwner && (
    <section className="mx-auto mt-8 w-full max-w-6xl px-2 sm:px-4" aria-labelledby="creator-posts-heading">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="creator-posts-heading" className="text-xl font-bold text-[var(--ink)] sm:text-2xl">
            {isOwner ? "Your posts" : `${profile.displayName}'s posts`}
          </h2>
          {!creatorPostsQuery.isError && !creatorPostsQuery.isLoading && (
            <p className="mt-1 text-sm text-[var(--muted)]">
              {totalCreatorPosts} {totalCreatorPosts === 1 ? "project" : "projects"}
            </p>
          )}
        </div>
        {isOwner && (
          <Link
            to="/posts/create"
            className="inline-flex min-h-11 items-center rounded-xl bg-[var(--brand-action)] px-4 text-sm font-semibold text-[var(--brand-action-text)] hover:opacity-90"
          >
            Upload artwork
          </Link>
        )}
      </header>

      {creatorPostsQuery.isLoading ? (
        <div className="flex justify-center py-10" role="status" aria-label="Loading creator posts">
          <Loader size="lg" />
        </div>
      ) : creatorPostsQuery.isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--danger)]" role="alert">
            This creator's posts couldn't be loaded. Please try again.
          </p>
          <Button type="button" className="mt-4" onClick={() => void creatorPostsQuery.refetch()}>
            Try again
          </Button>
        </Card>
      ) : creatorPosts.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-medium text-[var(--ink)]">
            {isOwner ? "You haven't shared a post yet." : "This creator hasn't shared a post yet."}
          </p>
          {isOwner && (
            <Link to="/posts/create" className="mt-3 inline-flex text-sm font-semibold text-[var(--brand)] hover:underline">
              Create your first post
            </Link>
          )}
        </Card>
      ) : (
        <>
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {creatorPosts.map((post) => <PostGalleryCard key={post._id} post={post} />)}
          </div>
          {creatorPostsQuery.hasNextPage && (
            <div className="mt-6 flex justify-center">
              <Button
                type="button"
                variant="outline"
                isLoading={creatorPostsQuery.isFetchingNextPage}
                onClick={() => void creatorPostsQuery.fetchNextPage()}
              >
                {creatorPostsQuery.isFetchingNextPage ? "Loading..." : "Load more posts"}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
    )}
    </>
  );
}
