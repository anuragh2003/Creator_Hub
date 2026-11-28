import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowUpRight,
  BadgeCheck,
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
  );
}
