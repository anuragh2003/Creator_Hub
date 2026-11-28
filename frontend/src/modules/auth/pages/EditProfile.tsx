import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ImagePlus,
  Link2,
  LoaderCircle,
  MapPin,
  Plus,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { authApi, userApi } from "../services";
import type { UserProfile } from "../types";
import { useAuth } from "../context/AuthContext";

const socialPlatforms = [
  ["website", "Website"],
  ["twitter", "Twitter / X"],
  ["instagram", "Instagram"],
  ["behance", "Behance"],
  ["dribbble", "Dribbble"],
  ["linkedin", "LinkedIn"],
  ["youtube", "YouTube"],
  ["github", "GitHub"],
] as const;

const MAX_AVATAR_SIZE = 10 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function addUniqueTag(current: string[], value: string): string[] {
  const tag = value.trim().replace(/,$/, "");
  if (!tag || current.some((item) => item.toLowerCase() === tag.toLowerCase())) return current;
  return [...current, tag];
}

export default function EditProfile() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [skillDraft, setSkillDraft] = useState("");
  const [interestDraft, setInterestDraft] = useState("");

  useEffect(() => {
    let active = true;
    authApi.getMe()
      .then((response) => {
        if (active) setProfile(response.data.data.user);
      })
      .catch(() => {
        if (active) setLoadError("We couldn't load your profile. Check your connection and try again.");
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setAvatarPreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setAvatarPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setProfile((current) => current ? { ...current, [key]: value } : current);
  };

  const updateSocialLink = (platform: string, value: string) => {
    setProfile((current) => current
      ? { ...current, socialLinks: { ...current.socialLinks, [platform]: value } }
      : current);
  };

  const chooseImage = (file?: File) => {
    if (!file) return;
    setError("");
    setSuccess("");
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setError("Choose a JPEG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setError("Your image needs to be smaller than 10 MB.");
      return;
    }
    setSelectedFile(file);
  };

  const uploadAvatar = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setError("");
    setSuccess("");
    try {
      const response = await userApi.uploadAvatar(selectedFile);
      setProfile(response.data.data);
      setSelectedFile(null);
      setSuccess("Your new portrait is in place.");
      await refreshUser();
    } catch (requestError: unknown) {
      const e = requestError as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message ?? "We couldn't upload that image. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const update = {
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio,
        portfolioUrl: profile.portfolioUrl,
        skills: profile.skills,
        interests: profile.interests,
        location: profile.location,
        socialLinks: profile.socialLinks,
        isPrivate: profile.isPrivate,
      };
      const response = await userApi.updateProfile(update);
      setProfile(response.data.data);
      setSuccess("Your profile changes are saved.");
      await refreshUser();
    } catch (requestError: unknown) {
      const e = requestError as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message ?? "We couldn't save your changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loadingProfile) {
    return <div className="creator-edit"><div className="profile-message" role="status">Getting your studio ready…</div></div>;
  }
  if (loadError || !profile) {
    return (
      <div className="creator-edit">
        <div className="profile-message is-error" role="alert">{loadError || "Profile unavailable."}</div>
        <button type="button" className="profile-back-link" onClick={() => navigate(0)}>Try again</button>
      </div>
    );
  }

  return (
    <article className="creator-edit">
      <div className="edit-topline">
        <button type="button" className="profile-back-link" onClick={() => navigate("/profile")}>
          <ArrowLeft size={15} /> Back to profile
        </button>
        <span className="profile-eyebrow">Make it feel like you</span>
      </div>

      <section className="edit-sheet">
        <header className="edit-sheet-head">
          <span className="profile-eyebrow">Your creative identity</span>
          <h1>Make this space yours.</h1>
          <p>A few details can help the right people find you, understand your work and start something together.</p>
        </header>

        <div className="edit-sheet-body">
          <section
            className="edit-avatar-row"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              chooseImage(event.dataTransfer.files[0]);
            }}
          >
            <div className="edit-avatar-preview">
              {avatarPreview || profile.avatarUrl ? (
                <img src={avatarPreview || profile.avatarUrl} alt="Profile image preview" />
              ) : (
                <UserRound size={32} strokeWidth={1.5} aria-hidden="true" />
              )}
            </div>
            <div className="edit-avatar-controls">
              <strong>Your profile picture</strong>
              <p>Drop an image here or choose a portrait (JPG, PNG, WebP or GIF · up to 10 MB).</p>
              <div className="edit-avatar-actions">
                <button type="button" className="edit-upload-button" onClick={() => fileInputRef.current?.click()}>
                  <ImagePlus size={14} /> Choose image
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES.join(",")}
                  onChange={(event) => {
                    chooseImage(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                  className="visually-hidden"
                  aria-label="Choose a profile picture"
                />
                {selectedFile && (
                  <>
                    <button type="button" className="edit-upload-button" onClick={() => void uploadAvatar()} disabled={uploading}>
                      {uploading ? <LoaderCircle size={14} className="loading-spin" /> : <Check size={14} />}
                      {uploading ? "Uploading…" : "Upload picture"}
                    </button>
                    <button type="button" className="edit-icon-button" onClick={() => setSelectedFile(null)} aria-label="Discard selected image">
                      <X size={15} />
                    </button>
                  </>
                )}
              </div>
              {selectedFile && <span className="edit-selected-file">{selectedFile.name} · Preview only until uploaded</span>}
            </div>
          </section>

          <form onSubmit={save} className="edit-form">
            <section className="edit-form-section">
              <div className="edit-section-heading">
                <h2>The introduction</h2>
                <p>Start with the details people will remember.</p>
              </div>
              <div className="edit-form-grid">
                <div className="edit-field">
                  <label htmlFor="edit-display-name">Display name</label>
                  <input id="edit-display-name" className="edit-control" value={profile.displayName} maxLength={60} required onChange={(event) => updateField("displayName", event.target.value)} />
                </div>
                <div className="edit-field">
                  <label htmlFor="edit-username">Username</label>
                  <input id="edit-username" className="edit-control" value={profile.username} minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" required onChange={(event) => updateField("username", event.target.value)} />
                </div>
              </div>
              <div className="edit-field">
                <label htmlFor="edit-bio">A little about you</label>
                <textarea id="edit-bio" className="edit-control" value={profile.bio ?? ""} maxLength={500} placeholder="What are you making, exploring, or curious about?" onChange={(event) => updateField("bio", event.target.value)} />
                <span className="edit-counter">{(profile.bio ?? "").length} / 500</span>
              </div>
              <div className="edit-form-grid">
                <div className="edit-field">
                  <label htmlFor="edit-location">Your place in the world</label>
                  <div className="edit-control-wrap">
                    <MapPin size={15} aria-hidden="true" />
                    <input id="edit-location" className="edit-control has-leading-icon" value={profile.location ?? ""} maxLength={120} placeholder="City, country" onChange={(event) => updateField("location", event.target.value)} />
                  </div>
                </div>
                <div className="edit-field">
                  <label htmlFor="edit-portfolio">Portfolio</label>
                  <div className="edit-control-wrap">
                    <Link2 size={15} aria-hidden="true" />
                    <input id="edit-portfolio" className="edit-control has-leading-icon" type="url" value={profile.portfolioUrl ?? ""} placeholder="https://your-work.com" onChange={(event) => updateField("portfolioUrl", event.target.value)} />
                  </div>
                </div>
              </div>
            </section>

            <section className="edit-form-section">
              <div className="edit-section-heading">
                <h2>Your creative practice</h2>
                <p>Tell people what you do and what keeps you curious.</p>
              </div>
              <TagEditor
                label="Skills"
                icon={<Sparkles size={15} />}
                values={profile.skills ?? []}
                draft={skillDraft}
                setDraft={setSkillDraft}
                onChange={(values) => updateField("skills", values)}
                placeholder="Illustration, art direction…"
              />
              <TagEditor
                label="Interests"
                icon={<Plus size={15} />}
                values={profile.interests ?? []}
                draft={interestDraft}
                setDraft={setInterestDraft}
                onChange={(values) => updateField("interests", values)}
                placeholder="Printmaking, slow living…"
              />
            </section>

            <section className="edit-form-section">
              <div className="edit-section-heading">
                <h2>Find me around</h2>
                <p>Only add the places you actually want people to visit.</p>
              </div>
              <div className="edit-form-grid">
                {socialPlatforms.map(([key, label]) => (
                  <div className="edit-field" key={key}>
                    <label htmlFor={`social-${key}`}>{label}</label>
                    <input
                      id={`social-${key}`}
                      className="edit-control"
                      type="url"
                      placeholder="https://"
                      value={profile.socialLinks?.[key] ?? ""}
                      onChange={(event) => updateSocialLink(key, event.target.value)}
                    />
                  </div>
                ))}
              </div>
            </section>

            <section className="edit-form-section">
              <div className="edit-section-heading">
                <h2>A little privacy</h2>
                <p>You can change this whenever you like.</p>
              </div>
              <label className="edit-privacy">
                <input
                  type="checkbox"
                  checked={profile.isPrivate}
                  onChange={(event) => updateField("isPrivate", event.target.checked)}
                />
                <span>
                  <strong>Keep my studio private</strong>
                  <p>Your profile is only visible to you while this is turned on.</p>
                </span>
              </label>
            </section>

            {error && <p className="edit-form-feedback is-error" role="alert">{error}</p>}
            {success && <p className="edit-form-feedback is-success" role="status">{success}</p>}

            <div className="edit-form-actions">
              <button type="button" className="edit-button" onClick={() => navigate("/profile")}>Cancel</button>
              <button type="submit" className="edit-button edit-button-primary" disabled={saving}>
                {saving ? <LoaderCircle size={15} className="loading-spin" /> : <Check size={15} />}
                {saving ? "Saving your changes…" : "Save your profile"}
                {!saving && <ArrowUpRight size={14} />}
              </button>
            </div>
          </form>
        </div>
      </section>
    </article>
  );
}

interface TagEditorProps {
  label: string;
  icon: ReactNode;
  values: string[];
  draft: string;
  setDraft: (value: string) => void;
  onChange: (values: string[]) => void;
  placeholder: string;
}

function TagEditor({ label, icon, values, draft, setDraft, onChange, placeholder }: TagEditorProps) {
  const commitDraft = () => {
    const next = addUniqueTag(values, draft);
    if (next !== values) onChange(next);
    setDraft("");
  };

  return (
    <div className="edit-field">
      <label>{label}</label>
      <div className="tag-editor">
        <div className="tag-editor-list">
          {values.map((value) => (
            <span className="edit-tag" key={value}>
              {value}
              <button
                type="button"
                aria-label={`Remove ${value} from ${label.toLowerCase()}`}
                onClick={() => onChange(values.filter((item) => item !== value))}
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            value={draft}
            placeholder={values.length ? "Add another…" : placeholder}
            onChange={(event) => {
              if (event.target.value.includes(",")) {
                const entries = event.target.value.split(",");
                const lastEntry = entries.pop() ?? "";
                let next = values;
                entries.forEach((entry) => { next = addUniqueTag(next, entry); });
                if (next !== values) onChange(next);
                setDraft(lastEntry);
              } else {
                setDraft(event.target.value);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitDraft();
              }
              if (event.key === "Backspace" && !draft && values.length) {
                onChange(values.slice(0, -1));
              }
            }}
            onBlur={commitDraft}
            aria-label={`Add ${label.toLowerCase()}`}
          />
        </div>
        <span className="tag-editor-icon" aria-hidden="true">{icon}</span>
      </div>
      <span className="edit-field-help">Type a {label === "Skills" ? "skill" : "interest"} and press Enter or a comma to add it. Select a tag's × to remove it.</span>
    </div>
  );
}
