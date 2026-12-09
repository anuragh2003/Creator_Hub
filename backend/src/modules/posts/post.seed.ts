import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
import { PostModel, POST_CATEGORIES } from "./post.model.js";
import type { PostCategory, PostMediaType } from "./post.model.js";
import { UserModel } from "../users/user.model.js";

interface DemoCreator {
  key: string;
  username: string;
  email: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  skills: string[];
  interests: string[];
}

interface DemoPost {
  key: string;
  creatorKey: string;
  title: string;
  description: string;
  category: PostCategory;
  mediaUrl: string;
  mediaType: PostMediaType;
  mediaFileName: string;
  hashtags: string[];
  legacyShowcaseKey?: PostCategory;
}

const demoCreators: DemoCreator[] = [
  {
    key: "creator-ava",
    username: "ava_makes",
    email: "ava.makes@creatorhub.example",
    displayName: "Ava Morgan",
    bio: "Illustrator collecting small moments, bold colors, and good stories.",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80",
    skills: ["Illustration", "Digital painting"],
    interests: ["Color studies", "Sketchbooks", "Storytelling"],
  },
  {
    key: "creator-eli",
    username: "eli_frames",
    email: "eli.frames@creatorhub.example",
    displayName: "Eli Carter",
    bio: "Photographer finding quiet light in familiar places.",
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80",
    skills: ["Photography", "Photo editing"],
    interests: ["Landscapes", "Architecture", "Long walks"],
  },
  {
    key: "creator-mika",
    username: "mika_motion",
    email: "mika.motion@creatorhub.example",
    displayName: "Mika Tanaka",
    bio: "Motion designer experimenting with playful loops and soft movement.",
    avatarUrl: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=256&q=80",
    skills: ["Animation", "Motion design"],
    interests: ["Short films", "Nature", "Sound"],
  },
  {
    key: "creator-rory",
    username: "rory_studio",
    email: "rory.studio@creatorhub.example",
    displayName: "Rory Patel",
    bio: "Designer making useful things feel a little more human.",
    avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&q=80",
    skills: ["Graphic design", "Typography"],
    interests: ["Editorial design", "Print", "Everyday objects"],
  },
  {
    key: "creator-noah",
    username: "noah_sound",
    email: "noah.sound@creatorhub.example",
    displayName: "Noah Reed",
    bio: "Independent musician building gentle tracks from field recordings and synths.",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80",
    skills: ["Music production", "Audio editing"],
    interests: ["Ambient music", "Field recording", "Live sessions"],
  },
];

const demoPosts: DemoPost[] = [
  {
    key: "ava-illustration-01",
    legacyShowcaseKey: "illustration",
    creatorKey: "creator-ava",
    title: "Blue-hour sketchbook study",
    description: "A few loose shapes and cool colors from the end of a long drawing day.",
    category: "illustration",
    mediaUrl: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "blue-hour-sketch.jpg",
    hashtags: ["illustration", "sketchbook"],
  },
  {
    key: "eli-photography-01",
    legacyShowcaseKey: "photography",
    creatorKey: "creator-eli",
    title: "First light over the valley",
    description: "The trail was quiet, the air was cold, and the clouds stayed just long enough.",
    category: "photography",
    mediaUrl: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "valley-first-light.jpg",
    hashtags: ["photography", "landscape"],
  },
  {
    key: "rory-design-01",
    legacyShowcaseKey: "design",
    creatorKey: "creator-rory",
    title: "A calmer workspace layout",
    description: "Testing a little more breathing room in a concept for a creative workspace.",
    category: "design",
    mediaUrl: "https://images.unsplash.com/photo-1523726491678-bf852e717f6a?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "calmer-layout.jpg",
    hashtags: ["design", "layout"],
  },
  {
    key: "ava-drawing-painting-01",
    creatorKey: "creator-ava",
    title: "Layered color from the garden",
    description: "A small painting study built from loose shapes, warm pigment, and the last light of the afternoon.",
    category: "drawing_painting",
    mediaUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "layered-color-study.jpg",
    hashtags: ["painting", "colorstudy"],
  },
  {
    key: "mika-animation-01",
    legacyShowcaseKey: "animation",
    creatorKey: "creator-mika",
    title: "Wildflowers in motion",
    description: "A short motion study inspired by the way a field moves in a light breeze.",
    category: "animation",
    mediaUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    mediaType: "video",
    mediaFileName: "wildflowers-motion.mp4",
    hashtags: ["animation", "motion"],
  },
  {
    key: "noah-music-01",
    legacyShowcaseKey: "music",
    creatorKey: "creator-noah",
    title: "Window seat at dusk",
    description: "A slow instrumental sketch for the last few minutes of daylight.",
    category: "music",
    mediaUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    mediaType: "audio",
    mediaFileName: "window-seat-at-dusk.mp3",
    hashtags: ["music", "instrumental"],
  },
  {
    key: "ava-writing-01",
    legacyShowcaseKey: "writing",
    creatorKey: "creator-ava",
    title: "Notes from a long walk",
    description: "A handful of lines about noticing the small things on the way home.",
    category: "writing",
    mediaUrl: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "walk-notes.jpg",
    hashtags: ["writing", "notes"],
  },
  {
    key: "eli-other-01",
    legacyShowcaseKey: "other",
    creatorKey: "creator-eli",
    title: "Small details in the workshop",
    description: "A close look at the tools and textures that make a working space feel lived in.",
    category: "other",
    mediaUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "workshop-details.jpg",
    hashtags: ["creative", "details"],
  },
  {
    key: "eli-photography-02",
    creatorKey: "creator-eli",
    title: "Lines above the street",
    description: "Looking up turned a familiar block into a collection of shapes and shadows.",
    category: "photography",
    mediaUrl: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "city-lines.jpg",
    hashtags: ["photography", "architecture"],
  },
  {
    key: "rory-design-02",
    creatorKey: "creator-rory",
    title: "Paper, type, and negative space",
    description: "A print direction exploring a quieter type scale and a warmer paper tone.",
    category: "design",
    mediaUrl: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "paper-and-type.jpg",
    hashtags: ["design", "typography"],
  },
  {
    key: "noah-music-02",
    creatorKey: "creator-noah",
    title: "Before the session",
    description: "A quiet corner of the studio just before the first note.",
    category: "music",
    mediaUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "before-the-session.jpg",
    hashtags: ["music", "studio"],
  },
  {
    key: "mika-illustration-02",
    creatorKey: "creator-mika",
    title: "Color tests for the next scene",
    description: "Trying a warmer palette before turning this idea into a short animated loop.",
    category: "illustration",
    mediaUrl: "https://images.unsplash.com/photo-1536924940846-227afb31e2a5?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "scene-color-tests.jpg",
    hashtags: ["illustration", "color"],
  },
  {
    key: "rory-other-02",
    creatorKey: "creator-rory",
    title: "A prototype on the workbench",
    description: "A first pass at a small object designed to make everyday desk work easier.",
    category: "other",
    mediaUrl: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1200&q=80",
    mediaType: "image",
    mediaFileName: "desk-prototype.jpg",
    hashtags: ["prototype", "making"],
  },
];

const duplicateKeyCode = 11000;
let demoContentReady = false;
let demoContentPromise: Promise<void> | null = null;

function isDuplicateKeyError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === duplicateKeyCode
  );
}

async function ensureDemoCreators(): Promise<Map<string, string>> {
  await UserModel.init();
  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 12);
  const createdAt = new Date();
  const creatorIds = new Map<string, string>();

  for (const creator of demoCreators) {
    try {
      const user = await UserModel.findOneAndUpdate(
        { demoKey: creator.key },
        {
          $setOnInsert: {
            ...creator,
            demoKey: creator.key,
            passwordHash,
            isPrivate: false,
            role: "user",
            followersCount: 0,
            followingCount: 0,
            isVerified: false,
            isActive: true,
            socialLinks: {},
            createdAt,
            updatedAt: createdAt,
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true, timestamps: false }
      ).select("_id");

      if (!user) throw new Error(`Could not create demo creator ${creator.key}`);
      creatorIds.set(creator.key, user._id.toString());
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      const existing = await UserModel.findOne({ demoKey: creator.key }).select("_id");
      if (!existing) throw error;
      creatorIds.set(creator.key, existing._id.toString());
    }
  }

  return creatorIds;
}

function getPostValues(seed: DemoPost, creatorId: string) {
  return {
    author: creatorId,
    title: seed.title,
    description: seed.description,
    category: seed.category,
    mediaUrl: seed.mediaUrl,
    mediaUrls: [seed.mediaUrl],
    mediaType: seed.mediaType,
    mediaFileName: seed.mediaFileName,
    hashtags: seed.hashtags,
    tags: seed.hashtags,
    likesCount: 0,
    commentsCount: 0,
    viewsCount: 0,
    isPublished: true,
    isShowcase: false,
    isDemo: true,
    demoPostKey: seed.key,
  };
}

async function ensureDemoPost(seed: DemoPost, creatorId: string, createdAt: Date): Promise<void> {
  const values = getPostValues(seed, creatorId);
  if (seed.legacyShowcaseKey) {
    const legacyPost = await PostModel.findOne({
      showcaseKey: seed.legacyShowcaseKey,
      isShowcase: true,
    }).select("_id");

    if (legacyPost) {
      await PostModel.updateOne(
        { _id: legacyPost._id },
        {
          $set: values,
          $unset: { showcaseKey: 1, mediaPublicId: 1 },
        },
        { timestamps: false }
      );
      return;
    }
  }

  try {
    await PostModel.updateOne(
      { demoPostKey: seed.key },
      {
        $setOnInsert: {
          ...values,
          createdAt,
          updatedAt: createdAt,
        },
      },
      { upsert: true, timestamps: false }
    );
  } catch (error) {
    if (!isDuplicateKeyError(error) || !(await PostModel.exists({ demoPostKey: seed.key }))) {
      throw error;
    }
  }
}

async function seedDemoContent(): Promise<void> {
  const categoriesWithPosts = new Set(demoPosts.map((post) => post.category));
  const missingCategories = POST_CATEGORIES.filter((category) => !categoriesWithPosts.has(category));
  if (missingCategories.length) {
    throw new Error(`Demo posts are missing categories: ${missingCategories.join(", ")}`);
  }

  await PostModel.init();
  const creatorIds = await ensureDemoCreators();
  const now = Date.now();
  await Promise.all(
    demoPosts.map((post, index) => {
      const creatorId = creatorIds.get(post.creatorKey);
      if (!creatorId) throw new Error(`Missing demo creator ${post.creatorKey}`);
      const createdAt = new Date(now - index * 6 * 60 * 60 * 1000);
      return ensureDemoPost(post, creatorId, createdAt);
    })
  );
  demoContentReady = true;
}

export async function ensureDemoContent(): Promise<void> {
  if (demoContentReady) return;
  if (!demoContentPromise) {
    demoContentPromise = seedDemoContent().finally(() => {
      demoContentPromise = null;
    });
  }
  await demoContentPromise;
}
