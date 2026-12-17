export type AppView =
  | "home"
  | "tools"
  | "explore"
  | "library"
  | "pricing"
  | "help"
  | "privacy"
  | "terms"
  | "admin";

export type StudioToolId =
  | "image-to-prompt"
  | "image-generator"
  | "prompt-enhancer"
  | "image-enhancer"
  | "background-remover"
  | "image-restyler"
  | "logo-maker"
  | "social-maker"
  | "photo-description"
  | "creative-assistant";

export interface GuestSession {
  sessionId: string;
  tier: "free" | "premium";
  creditsRemaining: number;
  creditsMax: number;
  resetAt: string;
  licenseKey?: string;
  planName?: string;
}

export interface StudioToolInfo {
  id: StudioToolId;
  title: string;
  subtitle: string;
  category: "Vision & Reverse" | "Generation" | "Enhancement & Editing" | "Design & Marketing" | "Creative Intelligence";
  creditsCost: number;
  premiumOnly?: boolean;
  tagline: string;
  features: string[];
}

export interface EnhancedPromptResult {
  original: string;
  variations: {
    midjourney: string;
    flux: string;
    octane3d: string;
    minimalist: string;
  };
  negativePrompt: string;
  suggestedAspectRatio: string;
  lightingStyle: string;
  cameraSettings: string;
}

export interface GeneratedImageResult {
  imageUrl: string;
  prompt: string;
  aspectRatio: string;
  stylePreset: string;
  seed?: number;
  generatedAt: string;
}

export interface EnhancedImageResult {
  enhancedImageUrl: string;
  analysis: {
    colorGrade: string;
    lightingAdjustment: string;
    clarityScore: string;
    recommendedTags: string[];
  };
  reconstructionPrompt: string;
}

export interface BackgroundRemovedResult {
  cutoutImageUrl: string;
  detectedSubject: string;
  edgeQuality: string;
}

export interface RestyledImageResult {
  restyledImageUrl: string;
  targetStyle: string;
  appliedTechnique: string;
  generatedPrompt: string;
}

export interface LogoResult {
  logoImageUrl: string;
  brandName: string;
  conceptSummary: string;
  colorPalette: string[];
  vectorPrompt: string;
}

export interface SocialDesignResult {
  graphicUrl: string;
  platform: "instagram" | "youtube" | "twitter" | "linkedin";
  headline: string;
  captionCopy: string;
  hashtags: string[];
}

export interface PhotoDescriptionResult {
  altTextAccessibility: string;
  editorialCaption: string;
  ecommerceListing: {
    title: string;
    bulletPoints: string[];
    seoMetaDescription: string;
  };
  tags: string[];
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  palette?: string[];
  suggestedPrompts?: string[];
}

export interface PromptLibraryItem {
  id: string;
  title: string;
  category: "3D Art" | "Photography" | "Architecture" | "Logos & Brand" | "Character & Anime" | "Cyberpunk" | "Fashion Studio";
  prompt: string;
  negativePrompt?: string;
  engine: "Midjourney" | "Flux" | "Stable Diffusion" | "Universal";
  aspectRatio: string;
  tags: string[];
  likes: number;
  featuredThumbnail?: string;
}

export interface ExploreCreation {
  id: string;
  title: string;
  toolUsed: string;
  author: string;
  imageUrl: string;
  prompt: string;
  tags: string[];
  likes: number;
}

export interface AdminStats {
  totalRequests: number;
  totalTokensEst: number;
  activeSessions: number;
  creditsBurnedToday: number;
  toolBreakdown: Record<string, number>;
  recentErrors: Array<{ timestamp: string; tool: string; error: string }>;
  activeLicenses: Array<{ key: string; plan: string; createdAt: string; activations: number }>;
  freeDailyCreditsSetting: number;
}
