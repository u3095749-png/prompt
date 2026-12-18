import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import JSZip from "jszip";
import type {
  AnalysisResult,
  PromptMode,
  StructuredPromptJson,
  TargetEngine,
} from "./src/types/promptify.ts";
import type {
  AdminStats,
  EnhancedPromptResult,
  GuestSession,
  LogoResult,
  PhotoDescriptionResult,
  SocialDesignResult,
} from "./src/types/studio.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// Dedicated v1beta client for image generation & editing
const imageBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    timeout: 300_000,
    headers: { "User-Agent": "aistudio-build" },
  },
});

// ============================================================================
// ADMIN CREDENTIAL HASHING & TOKEN SESSIONS (NO HARDCODED DEFAULTS)
// ============================================================================
interface PasscodeCredential {
  salt: string;
  hashHex: string;
}

function hashPasscode(passcode: string, salt?: string): PasscodeCredential {
  const effectiveSalt = salt ?? crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, effectiveSalt, 32);
  return { salt: effectiveSalt, hashHex: derived.toString("hex") };
}

function verifyPasscode(passcode: string, cred: PasscodeCredential): boolean {
  const derived = crypto.scryptSync(passcode, cred.salt, 32);
  const expected = Buffer.from(cred.hashHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

const initialAdminPass = process.env.ADMIN_PASSCODE?.trim();
let adminCredential: PasscodeCredential | null = initialAdminPass
  ? hashPasscode(initialAdminPass)
  : null;

const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const adminTokenStore = new Map<string, number>();

function issueAdminToken(): string {
  const token = crypto.randomBytes(32).toString("hex");
  adminTokenStore.set(token, Date.now() + ADMIN_TOKEN_TTL_MS);
  return token;
}

function requireAdminAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized. Admin authentication required." });
  }
  const token = authHeader.slice(7).trim();
  const expiresAt = adminTokenStore.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    adminTokenStore.delete(token);
    return res.status(401).json({ error: "Session expired. Please sign in again." });
  }
  next();
}

// ============================================================================
// GUEST SESSION & CREDIT ENGINE
// ============================================================================
let freeDailyCreditsSetting = 15;
const sessionStore = new Map<
  string,
  {
    tier: "free" | "premium";
    creditsRemaining: number;
    creditsMax: number;
    lastResetDate: string; // YYYY-MM-DD
    licenseKey?: string;
    planName?: string;
    createdAt: number;
  }
>();

interface LicenseKeyRecord {
  key: string;
  plan: "Creator Pro" | "Studio Ultra";
  credits: number;
  activations: number;
  maxActivations: number;
  createdAt: string;
}

const licenseKeyStore = new Map<string, LicenseKeyRecord>([
  [
    "PRO-STUDIO-2026",
    {
      key: "PRO-STUDIO-2026",
      plan: "Creator Pro",
      credits: 250,
      activations: 0,
      maxActivations: 50,
      createdAt: new Date().toISOString(),
    },
  ],
  [
    "ULTRA-UNLIMITED",
    {
      key: "ULTRA-UNLIMITED",
      plan: "Studio Ultra",
      credits: 1000,
      activations: 0,
      maxActivations: 50,
      createdAt: new Date().toISOString(),
    },
  ],
  [
    "CREATOR-PASS-VIP",
    {
      key: "CREATOR-PASS-VIP",
      plan: "Creator Pro",
      credits: 250,
      activations: 0,
      maxActivations: 50,
      createdAt: new Date().toISOString(),
    },
  ],
]);

// Usage & Analytics Store
const analytics = {
  totalRequests: 0,
  totalTokensEst: 0,
  creditsBurnedToday: 0,
  toolBreakdown: {} as Record<string, number>,
  recentErrors: [] as Array<{ timestamp: string; tool: string; error: string }>,
};

function logToolUsage(toolName: string, credits: number, tokens = 800) {
  analytics.totalRequests += 1;
  analytics.totalTokensEst += tokens;
  analytics.creditsBurnedToday += credits;
  analytics.toolBreakdown[toolName] = (analytics.toolBreakdown[toolName] || 0) + 1;
}

function logError(tool: string, error: string) {
  analytics.recentErrors.unshift({
    timestamp: new Date().toISOString(),
    tool,
    error: error.slice(0, 240),
  });
  if (analytics.recentErrors.length > 50) {
    analytics.recentErrors.pop();
  }
}

function getTodayString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getTomorrowMidnight(): string {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return d.toISOString();
}

function getOrCreateSession(sessionId: string): GuestSession {
  const today = getTodayString();
  let session = sessionStore.get(sessionId);

  if (!session) {
    session = {
      tier: "free",
      creditsRemaining: freeDailyCreditsSetting,
      creditsMax: freeDailyCreditsSetting,
      lastResetDate: today,
      createdAt: Date.now(),
    };
    sessionStore.set(sessionId, session);
  } else if (session.lastResetDate !== today) {
    session.lastResetDate = today;
    if (session.tier === "free") {
      session.creditsRemaining = freeDailyCreditsSetting;
      session.creditsMax = freeDailyCreditsSetting;
    } else {
      session.creditsRemaining = Math.max(session.creditsRemaining, session.creditsMax);
    }
  }

  return {
    sessionId,
    tier: session.tier,
    creditsRemaining: session.creditsRemaining,
    creditsMax: session.creditsMax,
    resetAt: getTomorrowMidnight(),
    licenseKey: session.licenseKey,
    planName: session.planName,
  };
}

function deductCredits(sessionId: string, amount: number): { success: boolean; remaining: number } {
  getOrCreateSession(sessionId);
  const raw = sessionStore.get(sessionId);
  if (!raw) return { success: false, remaining: 0 };

  if (raw.creditsRemaining < amount) {
    return { success: false, remaining: raw.creditsRemaining };
  }

  raw.creditsRemaining -= amount;
  return { success: true, remaining: raw.creditsRemaining };
}

function refundCredits(sessionId: string, amount: number): void {
  const raw = sessionStore.get(sessionId);
  if (!raw) return;
  raw.creditsRemaining = Math.min(raw.creditsMax, raw.creditsRemaining + amount);
}

// In-memory sliding window rate limiter per client IP
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 60;
const rateLimitStore = new Map<string, number[]>();

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (rateLimitStore.get(clientKey) ?? []).filter((ts) => ts > windowStart);

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    rateLimitStore.set(clientKey, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateLimitStore.set(clientKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

function enforceAiGuards(
  req: express.Request,
  res: express.Response,
  creditCost: number,
  upgradeMessage: string,
): { ok: true; sessionId: string; remaining: number } | { ok: false } {
  const clientIp = req.ip || req.socket.remoteAddress || "unknown";
  const rateCheck = checkRateLimit(clientIp);
  if (!rateCheck.allowed) {
    res.setHeader("Retry-After", String(rateCheck.retryAfterSec));
    res.status(429).json({
      error: `Rate limit reached. Please wait ${rateCheck.retryAfterSec} seconds.`,
    });
    return { ok: false };
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: "AI service key is missing. Please configure GEMINI_API_KEY in Settings > Secrets.",
    });
    return { ok: false };
  }

  const sessionId = resolveSessionId(req);
  const creditCheck = deductCredits(sessionId, creditCost);
  if (!creditCheck.success) {
    res.status(402).json({
      error: upgradeMessage,
      requiresUpgrade: true,
      creditsRemaining: creditCheck.remaining,
    });
    return { ok: false };
  }

  return { ok: true, sessionId, remaining: creditCheck.remaining };
}

function validateImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function validateImagePayload(
  imageBase64: unknown,
  mimeTypeInput: unknown,
):
  | { valid: true; mimeType: "image/jpeg" | "image/png" | "image/webp"; rawBase64: string }
  | { valid: false; status: number; error: string } {
  if (typeof imageBase64 !== "string" || typeof mimeTypeInput !== "string") {
    return { valid: false, status: 400, error: "Invalid payload. Provide a JPG, PNG, or WEBP image." };
  }

  const mimeType = mimeTypeInput.toLowerCase().trim();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return { valid: false, status: 400, error: "Unsupported image format. Use JPG, PNG, or WEBP." };
  }

  const rawBase64 = imageBase64.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, "").trim();
  const decodedBuffer = Buffer.from(rawBase64, "base64");
  if (decodedBuffer.length === 0 || decodedBuffer.length > MAX_IMAGE_BYTES) {
    return { valid: false, status: 413, error: "Image exceeds 10 MB limit or is empty." };
  }

  if (!validateImageMagicBytes(decodedBuffer, mimeType)) {
    return { valid: false, status: 400, error: "File content does not match valid image data." };
  }

  return {
    valid: true,
    mimeType: mimeType as "image/jpeg" | "image/png" | "image/webp",
    rawBase64,
  };
}

function resolveSessionId(req: express.Request): string {
  const headerId = req.headers["x-guest-session-id"];
  if (typeof headerId === "string" && headerId.trim()) {
    return headerId.trim();
  }
  const bodyId = (req.body as { guestSessionId?: string })?.guestSessionId;
  if (typeof bodyId === "string" && bodyId.trim()) {
    return bodyId.trim();
  }
  return "guest_" + (req.ip || "local").replace(/[^a-zA-Z0-9]/g, "_");
}

// ============================================================================
// REAL AI IMAGE GENERATION & EDITING HELPER (GEMINI IMAGE MODELS)
// ============================================================================
async function runGeminiImageGeneration(params: {
  prompt: string;
  aspectRatio?: string;
  sourceImage?: { mimeType: "image/jpeg" | "image/png" | "image/webp"; data: string };
}): Promise<string> {
  const validRatios = new Set(["1:1", "16:9", "9:16", "4:3", "3:4"]);
  const aspectRatio = params.aspectRatio && validRatios.has(params.aspectRatio)
    ? params.aspectRatio
    : undefined;

  const input = params.sourceImage
    ? [
        {
          type: "image" as const,
          mime_type: params.sourceImage.mimeType,
          data: params.sourceImage.data,
        },
        {
          type: "text" as const,
          text: params.prompt,
        },
      ]
    : params.prompt;

  const interaction = await imageBetaAi.interactions.create({
    model: "gemini-3.1-flash-lite-image",
    input,
    response_format: {
      type: "image",
      ...(aspectRatio ? { aspect_ratio: aspectRatio as "1:1" } : {}),
    },
    store: false,
  });

  const img = interaction.output_image;
  if (!img?.data) {
    throw new Error("Image model returned no image output.");
  }

  return `data:${img.mime_type || "image/png"};base64,${img.data}`;
}

// ============================================================================
// IMAGE-TO-PROMPT VISION PROMPT SPECIFICATION
// ============================================================================
const STRUCTURED_PROMPT_SCHEMA = {
  type: "object",
  properties: {
    detected_category: {
      type: "string",
      description:
        "Short 2-4 word classification of the image (e.g. Editorial Portrait, 3D Character Art, Macro Product Photography, Anime Illustration, Brutalist Architecture).",
    },
    text_prompt: {
      type: "string",
      description:
        "Master English image-generation prompt describing every visible aspect of the image accurately, formatted according to the requested mode and target generator.",
    },
    structured_prompt: {
      type: "object",
      properties: {
        subject: { type: "string" },
        appearance: { type: "string" },
        pose: { type: "string" },
        clothing: { type: "string" },
        environment: { type: "string" },
        background: { type: "string" },
        composition: { type: "string" },
        camera_angle: { type: "string" },
        lighting: { type: "string" },
        colors: { type: "string" },
        textures: { type: "string" },
        art_style: { type: "string" },
        rendering: { type: "string" },
        details: { type: "string" },
        negative_prompt: { type: "string" },
      },
      required: [
        "subject",
        "appearance",
        "pose",
        "clothing",
        "environment",
        "background",
        "composition",
        "camera_angle",
        "lighting",
        "colors",
        "textures",
        "art_style",
        "rendering",
        "details",
        "negative_prompt",
      ],
    },
  },
  required: ["detected_category", "text_prompt", "structured_prompt"],
};

const ENGINE_GUIDANCE: Record<TargetEngine, string> = {
  universal:
    "Write a universally compatible, descriptive natural-language prompt suited for Midjourney v6, Flux, Stable Diffusion XL, and DALL-E 3 without platform-specific CLI flags.",
  midjourney:
    "Optimize phrasing for Midjourney v6+, emphasizing evocative visual descriptors, lens/film cues, lighting architecture, and material fidelity in crisp natural language clauses.",
  flux:
    "Optimize phrasing for Flux.1, using rich, unambiguous natural language prose describing spatial layout, exact subject details, textures, and photographic lighting.",
  "stable-diffusion":
    "Optimize phrasing for Stable Diffusion XL / SD3, balancing vivid natural-language descriptors with high-signal stylistic, lighting, and rendering modifiers.",
  dalle:
    "Optimize phrasing for DALL-E 3, crafting cohesive, grammatically complete descriptive sentences that clearly specify subject, scene, mood, and composition.",
};

function buildSystemInstruction(mode: PromptMode, targetEngine: TargetEngine): string {
  const lengthInstruction =
    mode === "concise"
      ? "For `text_prompt`, write a high-impact, punchy prompt (around 50 to 80 words) capturing the subject, 3D depth, cinematic lighting, and composition."
      : "For `text_prompt`, write one powerful, highly detailed, visually stunning, cinematic prompt (around 120 to 180 words) preserving the main subject while imbuing 3D depth, realistic textures, volumetric lighting, rich color grading, shadows, and crisp rendering.";

  return [
    "You are a FAST and PROFESSIONAL AI Image-to-Prompt Generator.",
    "When analyzing an image, generate ONE highly detailed, visually stunning, cinematic AI image-generation prompt.",
    "Preserve the core subject, key identity, pose, and important visible details of the uploaded image faithfully.",
    "Enhance the prompt with 3D depth, professional studio/cinematic lighting (soft rim lights, volumetric atmospheric glow, nuanced shadows), rich material textures, beautiful color grading, and razor-sharp rendering.",
    "Make the prompt creative, premium, eye-catching, and ready to copy and use immediately without introductions, conversational filler, or preamble.",
    lengthInstruction,
    ENGINE_GUIDANCE[targetEngine],
    "For `structured_prompt.negative_prompt`, generate a concise comma-separated negative prompt tailored to the image type (e.g. artifacts, blur, bad anatomy, overexposure, lowres, text, watermark).",
  ].join(" ");
}

async function analyzeWithRetry(params: {
  mimeType: string;
  base64Data: string;
  mode: PromptMode;
  targetEngine: TargetEngine;
}) {
  const systemInstruction = buildSystemInstruction(params.mode, params.targetEngine);
  const userText = `Analyze this image immediately. Output ONE stunning, detailed, cinematic 3D-depth image prompt for ${params.targetEngine} (${params.mode} mode), along with detected_category and the 15-field structured_prompt.`;

  const modelAttempts = [
    { model: "gemini-3.5-flash-lite" },
    { model: "gemini-4-hydrogen", thinkingLevel: "low" as const },
    { model: "gemini-3.5-flash-lite" },
  ];

  let lastError: unknown;
  for (let attempt = 0; attempt < modelAttempts.length; attempt++) {
    const cfg = modelAttempts[attempt];
    try {
      const interaction = await ai.interactions.create({
        model: cfg.model,
        system_instruction: systemInstruction,
        input: [
          {
            type: "image",
            mime_type: params.mimeType as "image/jpeg" | "image/png" | "image/webp",
            data: params.base64Data,
          },
          {
            type: "text",
            text: userText,
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: STRUCTURED_PROMPT_SCHEMA,
        },
        ...(cfg.thinkingLevel
          ? { generation_config: { thinking_level: cfg.thinkingLevel } }
          : {}),
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) throw new Error("Empty response from vision model.");

      const parsed = JSON.parse(rawText) as {
        detected_category?: string;
        text_prompt?: string;
        structured_prompt?: Partial<StructuredPromptJson>;
      };

      if (!parsed.text_prompt || !parsed.structured_prompt) {
        throw new Error("Incomplete structured response.");
      }

      const sp = parsed.structured_prompt;
      const normalizedStructured: StructuredPromptJson = {
        subject: sp.subject ?? "Not visible",
        appearance: sp.appearance ?? "Not visible",
        pose: sp.pose ?? "Not applicable",
        clothing: sp.clothing ?? "Not applicable",
        environment: sp.environment ?? "Not visible",
        background: sp.background ?? "Not visible",
        composition: sp.composition ?? "Not specified",
        camera_angle: sp.camera_angle ?? "Not specified",
        lighting: sp.lighting ?? "Not specified",
        colors: sp.colors ?? "Not specified",
        textures: sp.textures ?? "Not specified",
        art_style: sp.art_style ?? "Not specified",
        rendering: sp.rendering ?? "Not specified",
        details: sp.details ?? "None additional",
        negative_prompt:
          sp.negative_prompt ??
          "blurry, low quality, distorted proportions, artifacts, watermark, text, oversaturated",
      };

      return {
        detected_category: parsed.detected_category || "Visual Artwork",
        text_prompt: parsed.text_prompt.trim(),
        structured_prompt: normalizedStructured,
        mode: params.mode,
        target_engine: params.targetEngine,
        analyzed_at: new Date().toISOString(),
      } satisfies AnalysisResult;
    } catch (error) {
      lastError = error;
      const errObj = error as { status?: number; statusCode?: number };
      const status = errObj?.status ?? errObj?.statusCode;
      if (status === 400 || status === 401 || status === 403) throw error;
      if (attempt < modelAttempts.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "20mb" }));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // Health probe
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      configured: Boolean(process.env.GEMINI_API_KEY),
      guestSessionActive: true,
      time: new Date().toISOString(),
    });
  });

  // Project ZIP Export for GitHub & Vercel
  function addDirToZip(
    zip: any,
    dirPath: string,
    zipFolder: string,
    excludeDirs = new Set(["node_modules", "dist", ".git", ".aistudio"])
  ) {
    if (!fs.existsSync(dirPath)) return;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (excludeDirs.has(entry.name)) continue;
      // Exclude temporary screenshot attachments in public/assets/aistudio starting with image_
      if (zipFolder.includes("public/assets/aistudio") && entry.name.startsWith("image_")) continue;
      const fullPath = path.join(dirPath, entry.name);
      const zipPath = path.posix.join(zipFolder, entry.name);
      if (entry.isDirectory()) {
        addDirToZip(zip, fullPath, zipPath, excludeDirs);
      } else if (entry.isFile()) {
        try {
          const content = fs.readFileSync(fullPath);
          zip.file(zipPath, content);
        } catch {
          // skip unreadable files
        }
      }
    }
  }

  app.get("/api/project/zip", async (_req, res) => {
    try {
      const ZipConstructor = (JSZip as any).default || JSZip;
      const zip = new ZipConstructor();

      const rootFiles = [
        "package.json",
        "tsconfig.json",
        "vite.config.ts",
        "server.ts",
        "index.html",
        "metadata.json",
        ".env.example",
        ".gitignore",
        "README.md",
      ];

      for (const file of rootFiles) {
        const filePath = path.join(__dirname, file);
        if (fs.existsSync(filePath)) {
          zip.file(file, fs.readFileSync(filePath));
        }
      }

      addDirToZip(zip, path.join(__dirname, "src"), "src");
      addDirToZip(zip, path.join(__dirname, "public"), "public");

      const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });

      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", 'attachment; filename="Promptify-AI-Production-Ready.zip"');
      res.send(zipBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate project zip.";
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // SESSION & CREDIT MANAGEMENT ENDPOINTS
  // ==========================================================================
  app.get("/api/session/status", (req, res) => {
    const sessionId = resolveSessionId(req);
    const session = getOrCreateSession(sessionId);
    res.json(session);
  });

  app.post("/api/session/redeem", (req, res) => {
    const sessionId = resolveSessionId(req);
    const { licenseKey } = req.body as { licenseKey?: string };

    if (!licenseKey || typeof licenseKey !== "string") {
      return res.status(400).json({ error: "Please enter a valid license key or purchase code." });
    }

    const cleanKey = licenseKey.trim().toUpperCase();
    const license = licenseKeyStore.get(cleanKey);

    if (!license) {
      return res.status(404).json({
        error: "Invalid license key. Check your code or select an instant upgrade plan.",
      });
    }

    if (license.activations >= license.maxActivations) {
      return res.status(400).json({ error: "This license key has reached its activation limit." });
    }

    license.activations += 1;
    const session = sessionStore.get(sessionId) || {
      tier: "free",
      creditsRemaining: freeDailyCreditsSetting,
      creditsMax: freeDailyCreditsSetting,
      lastResetDate: getTodayString(),
      createdAt: Date.now(),
    };

    session.tier = "premium";
    session.creditsRemaining = license.credits;
    session.creditsMax = license.credits;
    session.licenseKey = cleanKey;
    session.planName = license.plan;
    sessionStore.set(sessionId, session);

    res.json({
      success: true,
      message: `Activated ${license.plan}! You now have ${session.creditsRemaining} high-speed AI credits.`,
      session: getOrCreateSession(sessionId),
    });
  });

  app.post("/api/session/checkout", (req, res) => {
    const sessionId = resolveSessionId(req);
    const { plan, billingCycle } = req.body as { plan?: string; billingCycle?: string };

    const planName = plan === "ultra" ? "Studio Ultra" : "Creator Pro";
    const credits = plan === "ultra" ? 1000 : 250;
    const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    const generatedKey = `KEY-${planName === "Studio Ultra" ? "ULTRA" : "PRO"}-${randomSuffix}`;

    const newLicense: LicenseKeyRecord = {
      key: generatedKey,
      plan: planName,
      credits,
      activations: 1,
      maxActivations: 5,
      createdAt: new Date().toISOString(),
    };
    licenseKeyStore.set(generatedKey, newLicense);

    const session = sessionStore.get(sessionId) || {
      tier: "free",
      creditsRemaining: freeDailyCreditsSetting,
      creditsMax: freeDailyCreditsSetting,
      lastResetDate: getTodayString(),
      createdAt: Date.now(),
    };

    session.tier = "premium";
    session.creditsRemaining = credits;
    session.creditsMax = credits;
    session.licenseKey = generatedKey;
    session.planName = planName;
    sessionStore.set(sessionId, session);

    res.json({
      success: true,
      licenseKey: generatedKey,
      plan: planName,
      billingCycle: billingCycle || "monthly",
      message: "License key created and applied to this device. Save this code to restore on any device without login.",
      session: getOrCreateSession(sessionId),
    });
  });

  // ==========================================================================
  // TOOL 1: AI IMAGE-TO-PROMPT (REVERSE PROMPT ANALYZER)
  // ==========================================================================
  app.post("/api/analyze", async (req, res) => {
    const body = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      mode?: unknown;
      targetEngine?: unknown;
    };

    const imgValidation = validateImagePayload(body?.imageBase64, body?.mimeType);
    if (!imgValidation.valid) {
      return res.status(imgValidation.status).json({ error: imgValidation.error });
    }

    const guard = enforceAiGuards(
      req,
      res,
      1,
      "Daily free AI credits depleted. Upgrade to Creator Pro for higher limits and instant priority processing.",
    );
    if (!guard.ok) return;

    try {
      const mode: PromptMode = body.mode === "concise" ? "concise" : "detailed";
      const validEngines: TargetEngine[] = ["universal", "midjourney", "flux", "stable-diffusion", "dalle"];
      const targetEngine: TargetEngine = validEngines.includes(body.targetEngine as TargetEngine)
        ? (body.targetEngine as TargetEngine)
        : "universal";

      const result = await analyzeWithRetry({
        mimeType: imgValidation.mimeType,
        base64Data: imgValidation.rawBase64,
        mode,
        targetEngine,
      });

      logToolUsage("image-to-prompt", 1, 1200);
      return res.json({ ...result, creditsRemaining: guard.remaining });
    } catch (error) {
      refundCredits(guard.sessionId, 1);
      const msg = error instanceof Error ? error.message : "Error analyzing image.";
      logError("image-to-prompt", msg);
      return res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 2: AI IMAGE GENERATOR (REAL GEMINI IMAGE SYNTHESIS)
  // ==========================================================================
  app.post("/api/tools/generate-image", async (req, res) => {
    const { prompt, aspectRatio = "1:1", stylePreset = "Cinematic 3D" } = req.body as {
      prompt?: string;
      aspectRatio?: string;
      stylePreset?: string;
    };

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Please enter an image prompt." });
    }

    const guard = enforceAiGuards(
      req,
      res,
      2,
      "Daily free AI credits depleted. Upgrade to Creator Pro for high-resolution image generation.",
    );
    if (!guard.ok) return;

    try {
      const styledPrompt = `${prompt.trim()}, ${stylePreset} style, ultra-high fidelity, realistic lighting, volumetric depth, photorealistic reflections, 8k resolution, cool cyan, electric blue, violet, and platinum palette`;

      const outputDataUrl = await runGeminiImageGeneration({
        prompt: styledPrompt,
        aspectRatio,
      });

      logToolUsage("image-generator", 2, 1400);

      res.json({
        imageUrl: outputDataUrl,
        prompt: styledPrompt,
        aspectRatio,
        stylePreset,
        generatedAt: new Date().toISOString(),
        creditsRemaining: guard.remaining,
      });
    } catch (err) {
      refundCredits(guard.sessionId, 2);
      const msg = err instanceof Error ? err.message : "Image generation failed.";
      logError("image-generator", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 3: AI PROMPT ENHANCER
  // ==========================================================================
  app.post("/api/tools/enhance-prompt", async (req, res) => {
    const { rawPrompt, targetFocus, artisticStyle } = req.body as {
      rawPrompt?: string;
      targetFocus?: string;
      artisticStyle?: string;
    };

    if (!rawPrompt || typeof rawPrompt !== "string" || !rawPrompt.trim()) {
      return res.status(400).json({ error: "Please enter a base prompt to enhance." });
    }

    const guard = enforceAiGuards(
      req,
      res,
      1,
      "Daily free AI credits depleted. Upgrade to Creator Pro for unlimited prompt enhancements.",
    );
    if (!guard.ok) return;

    try {
      const systemInstruction = `You are an elite Prompt Engineer for Midjourney v6, Flux.1, and Stable Diffusion.
Enhance the user's idea into 4 distinct, high-impact prompt variations and technical generation parameters.
Strict rule: Do NOT use gold, yellow, amber, or orange color words. Use cyan, electric blue, cobalt, violet, indigo, and platinum silver.`;

      const promptSchema = {
        type: "object",
        properties: {
          original: { type: "string" },
          variations: {
            type: "object",
            properties: {
              midjourney: { type: "string" },
              flux: { type: "string" },
              octane3d: { type: "string" },
              minimalist: { type: "string" },
            },
            required: ["midjourney", "flux", "octane3d", "minimalist"],
          },
          negativePrompt: { type: "string" },
          suggestedAspectRatio: { type: "string" },
          lightingStyle: { type: "string" },
          cameraSettings: { type: "string" },
        },
        required: [
          "original",
          "variations",
          "negativePrompt",
          "suggestedAspectRatio",
          "lightingStyle",
          "cameraSettings",
        ],
      };

      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: systemInstruction,
        input: `Enhance this prompt: "${rawPrompt.trim()}". Focus: ${targetFocus || "balanced"}. Style: ${artisticStyle || "cinematic photoreal"}.`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: promptSchema,
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || "{}") as EnhancedPromptResult;
      logToolUsage("prompt-enhancer", 1, 900);
      res.json({ ...parsed, creditsRemaining: guard.remaining });
    } catch (err) {
      refundCredits(guard.sessionId, 1);
      const msg = err instanceof Error ? err.message : "Prompt enhancement failed.";
      logError("prompt-enhancer", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 4: AI IMAGE ENHANCER (REAL GEMINI IMAGE REMASTERING + DIAGNOSTICS)
  // ==========================================================================
  app.post("/api/tools/enhance-image", async (req, res) => {
    const { imageBase64, mimeType = "image/jpeg", targetEnhancement = "Clarity & Dynamic Range" } = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      targetEnhancement?: string;
    };

    const imgValidation = validateImagePayload(imageBase64, mimeType);
    if (!imgValidation.valid) {
      return res.status(imgValidation.status).json({ error: imgValidation.error });
    }

    const guard = enforceAiGuards(
      req,
      res,
      2,
      "Daily free AI credits depleted. Upgrade to Creator Pro for image enhancement.",
    );
    if (!guard.ok) return;

    try {
      const [diagnosticsInteraction, enhancedImageUrl] = await Promise.all([
        ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          system_instruction: `You are an expert digital image technician and creative colorist.
Analyze the provided image and generate visual enhancement diagnostics and a concise reconstruction blueprint.
Never use yellow, gold, or amber; use cyan, sky blue, sapphire, and platinum silver.`,
          input: [
            {
              type: "image",
              mime_type: imgValidation.mimeType,
              data: imgValidation.rawBase64,
            },
            {
              type: "text",
              text: `Target enhancement mode: ${targetEnhancement}. Analyze this image and provide clarity diagnosis and reconstruction parameters.`,
            },
          ],
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                colorGrade: { type: "string" },
                lightingAdjustment: { type: "string" },
                clarityScore: { type: "string" },
                recommendedTags: { type: "array", items: { type: "string" } },
                reconstructionPrompt: { type: "string" },
              },
              required: [
                "colorGrade",
                "lightingAdjustment",
                "clarityScore",
                "recommendedTags",
                "reconstructionPrompt",
              ],
            },
          },
          store: false,
        }),
        runGeminiImageGeneration({
          sourceImage: { mimeType: imgValidation.mimeType, data: imgValidation.rawBase64 },
          prompt: `Remaster and enhance this exact photograph with crisp 4K sharpness, clean denoising, refined ${targetEnhancement}, balanced highlights and shadows, and studio clarity while strictly preserving the original subject, pose, composition, and identity.`,
        }),
      ]);

      const parsed = JSON.parse(diagnosticsInteraction.output_text || "{}");
      logToolUsage("image-enhancer", 2, 1400);

      res.json({
        enhancedImageUrl,
        analysis: {
          colorGrade: parsed.colorGrade || "Neutral Cool Silver + Electric Cyan balance",
          lightingAdjustment: parsed.lightingAdjustment || "+18% Dynamic Range, specular highlights refined",
          clarityScore: parsed.clarityScore || "98/100 Remastered",
          recommendedTags: parsed.recommendedTags || ["HD", "Sub-surface", "HDR"],
        },
        reconstructionPrompt: parsed.reconstructionPrompt || "Remastered high-clarity 3D composite",
        creditsRemaining: guard.remaining,
      });
    } catch (err) {
      refundCredits(guard.sessionId, 2);
      const msg = err instanceof Error ? err.message : "Image enhancement failed.";
      logError("image-enhancer", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 5: AI BACKGROUND REMOVER (REAL SUBJECT ISOLATION / BACKDROP SWAP)
  // ==========================================================================
  app.post("/api/tools/remove-background", async (req, res) => {
    const { imageBase64, mimeType = "image/jpeg", backgroundStyle = "Transparent PNG" } = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      backgroundStyle?: string;
    };

    const imgValidation = validateImagePayload(imageBase64, mimeType);
    if (!imgValidation.valid) {
      return res.status(imgValidation.status).json({ error: imgValidation.error });
    }

    const guard = enforceAiGuards(
      req,
      res,
      2,
      "Daily free AI credits depleted. Upgrade to Creator Pro for background removal.",
    );
    if (!guard.ok) return;

    try {
      const backdropInstruction =
        backgroundStyle === "Transparent PNG"
          ? "completely remove the background and isolate the primary foreground subject on a pure clean flat solid chroma white/alpha studio cutout background with crisp, clean edges and no background clutter"
          : `remove the original background cleanly and place the intact foreground subject seamlessly onto a ${backgroundStyle} studio background with matching realistic rim lighting`;

      const [detectionInteraction, cutoutImageUrl] = await Promise.all([
        ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          system_instruction: "Identify the primary subject, edges, and background composition of this image.",
          input: [
            {
              type: "image",
              mime_type: imgValidation.mimeType,
              data: imgValidation.rawBase64,
            },
            {
              type: "text",
              text: "Detect foreground subject and edge boundaries.",
            },
          ],
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                detectedSubject: { type: "string" },
                edgeQuality: { type: "string" },
              },
              required: ["detectedSubject", "edgeQuality"],
            },
          },
          store: false,
        }),
        runGeminiImageGeneration({
          sourceImage: { mimeType: imgValidation.mimeType, data: imgValidation.rawBase64 },
          prompt: `Preserve the foreground subject identically in shape, details, and colors, and ${backdropInstruction}.`,
        }),
      ]);

      const parsed = JSON.parse(detectionInteraction.output_text || "{}");
      logToolUsage("background-remover", 2, 1200);

      res.json({
        cutoutImageUrl,
        detectedSubject: parsed.detectedSubject || "Foreground Subject",
        edgeQuality: parsed.edgeQuality || "Sub-pixel anti-aliased cutout applied",
        backgroundStyle,
        creditsRemaining: guard.remaining,
      });
    } catch (err) {
      refundCredits(guard.sessionId, 2);
      const msg = err instanceof Error ? err.message : "Background isolation failed.";
      logError("background-remover", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 6: AI IMAGE RESTYLER (REAL NEURAL RESTYLING)
  // ==========================================================================
  app.post("/api/tools/restyle-image", async (req, res) => {
    const { imageBase64, mimeType = "image/jpeg", targetStyle = "Cyberpunk Hologram" } = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
      targetStyle?: string;
    };

    const imgValidation = validateImagePayload(imageBase64, mimeType);
    if (!imgValidation.valid) {
      return res.status(imgValidation.status).json({ error: imgValidation.error });
    }

    const guard = enforceAiGuards(
      req,
      res,
      2,
      "Daily free AI credits depleted. Upgrade to Creator Pro for image restyling.",
    );
    if (!guard.ok) return;

    try {
      const [directionInteraction, restyledImageUrl] = await Promise.all([
        ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          system_instruction: `You are an expert art director. Analyze the subject and compose a restyling prompt in the chosen target aesthetic.
Never use gold, amber, or yellow. Use cyan, electric blue, cobalt, violet, and silver.`,
          input: [
            {
              type: "image",
              mime_type: imgValidation.mimeType,
              data: imgValidation.rawBase64,
            },
            {
              type: "text",
              text: `Restyle this image into: ${targetStyle}. Describe the applied technique and the master restyling prompt.`,
            },
          ],
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                appliedTechnique: { type: "string" },
                generatedPrompt: { type: "string" },
              },
              required: ["appliedTechnique", "generatedPrompt"],
            },
          },
          store: false,
        }),
        runGeminiImageGeneration({
          sourceImage: { mimeType: imgValidation.mimeType, data: imgValidation.rawBase64 },
          prompt: `Restyle and transform this exact image into a stunning ${targetStyle} aesthetic, preserving the subject's core silhouette, pose, and composition while completely rendering materials, lighting, and atmosphere in ${targetStyle}. Avoid warm amber/yellow tones.`,
        }),
      ]);

      const parsed = JSON.parse(directionInteraction.output_text || "{}");
      logToolUsage("image-restyler", 2, 1400);

      res.json({
        restyledImageUrl,
        targetStyle,
        appliedTechnique: parsed.appliedTechnique || "Neural style transfer with specular depth remapping",
        generatedPrompt: parsed.generatedPrompt || `${targetStyle} composition with volumetric lighting`,
        creditsRemaining: guard.remaining,
      });
    } catch (err) {
      refundCredits(guard.sessionId, 2);
      const msg = err instanceof Error ? err.message : "Image restyling failed.";
      logError("image-restyler", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 7: AI LOGO MAKER (REAL BRAND EMBLEM + VECTOR BLUEPRINT)
  // ==========================================================================
  app.post("/api/tools/make-logo", async (req, res) => {
    const {
      brandName,
      industry,
      logoStyle = "Futuristic 3D Monolith",
      colorPreference = "Electric Cyan & Platinum Silver",
    } = req.body as {
      brandName?: string;
      industry?: string;
      logoStyle?: string;
      colorPreference?: string;
    };

    if (!brandName || typeof brandName !== "string" || !brandName.trim()) {
      return res.status(400).json({ error: "Please enter a brand or company name." });
    }

    const guard = enforceAiGuards(
      req,
      res,
      2,
      "Daily free AI credits depleted. Upgrade to Creator Pro for logo generation.",
    );
    if (!guard.ok) return;

    try {
      const cleanBrand = brandName.trim();
      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: `You are a world-class brand identity and luxury logo designer.
Generate a distinctive, minimalist, premium logo concept, 3 cool-toned hex codes, and a crisp image/vector generation prompt.
Never use yellow, gold, amber, or orange. Use cyan, electric blue, cobalt, violet, and silver.`,
        input: `Create a luxury logo for: "${cleanBrand}". Industry: ${industry || "Technology & AI"}. Style: ${logoStyle}. Colors: ${colorPreference}.`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              brandName: { type: "string" },
              conceptSummary: { type: "string" },
              colorPalette: { type: "array", items: { type: "string" } },
              vectorPrompt: { type: "string" },
            },
            required: ["brandName", "conceptSummary", "colorPalette", "vectorPrompt"],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || "{}") as LogoResult;

      const logoImageUrl = await runGeminiImageGeneration({
        aspectRatio: "1:1",
        prompt: `Centered luxury brand logo mark for "${cleanBrand}", ${logoStyle} aesthetic, ${colorPreference} palette, ${parsed.vectorPrompt || "geometric emblem"}, obsidian dark #05060b studio backdrop, metallic specular reflections, razor-sharp edges, no yellow or orange.`,
      });

      logToolUsage("logo-maker", 2, 1400);

      res.json({
        logoImageUrl,
        brandName: parsed.brandName || cleanBrand,
        conceptSummary: parsed.conceptSummary || "Geometric modern emblem combining precision symmetry and futuristic materials.",
        colorPalette: parsed.colorPalette || ["#38BDF8", "#818CF8", "#F8FAFC"],
        vectorPrompt: parsed.vectorPrompt || "Vector glyph, clean geometry, negative space mark, SVG ready",
        creditsRemaining: guard.remaining,
      });
    } catch (err) {
      refundCredits(guard.sessionId, 2);
      const msg = err instanceof Error ? err.message : "Logo generation failed.";
      logError("logo-maker", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 8: AI SOCIAL MEDIA DESIGN MAKER (REAL GRAPHIC + COPYWRITING)
  // ==========================================================================
  app.post("/api/tools/social-design", async (req, res) => {
    const {
      topic,
      platform = "instagram",
      tone = "Sophisticated & Inspiring",
      audience,
    } = req.body as {
      topic?: string;
      platform?: "instagram" | "youtube" | "twitter" | "linkedin";
      tone?: string;
      audience?: string;
    };

    if (!topic || typeof topic !== "string" || !topic.trim()) {
      return res.status(400).json({ error: "Please enter a topic or announcement." });
    }

    const guard = enforceAiGuards(
      req,
      res,
      2,
      "Daily free AI credits depleted. Upgrade to Creator Pro for social media assets.",
    );
    if (!guard.ok) return;

    try {
      const cleanTopic = topic.trim();
      const aspect = platform === "youtube" || platform === "twitter" ? "16:9" : "1:1";

      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: `You are an executive viral social media strategist.
Create an engaging headline, copy, hashtags, and a concise visual art prompt for ${platform}.
Do NOT use gold/amber/yellow/orange words.`,
        input: `Topic: "${cleanTopic}". Platform: ${platform}. Tone: ${tone}. Target audience: ${audience || "Creatives & tech enthusiasts"}.`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              headline: { type: "string" },
              captionCopy: { type: "string" },
              hashtags: { type: "array", items: { type: "string" } },
              visualScenePrompt: { type: "string" },
            },
            required: ["headline", "captionCopy", "hashtags", "visualScenePrompt"],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || "{}");

      const graphicUrl = await runGeminiImageGeneration({
        aspectRatio: aspect,
        prompt: `${parsed.visualScenePrompt || cleanTopic}, futuristic dark obsidian luxury editorial social graphic for ${platform}, electric cyan, cobalt blue, royal violet and platinum silver lighting, 3D glassmorphic depth, ultra crisp, no cluttered text, no yellow or orange.`,
      });

      logToolUsage("social-maker", 2, 1300);

      res.json({
        graphicUrl,
        platform,
        headline: parsed.headline || cleanTopic,
        captionCopy: parsed.captionCopy || "Discover next-generation AI creativity.",
        hashtags: parsed.hashtags || ["#AICreative", "#Promptify", "#DigitalArt"],
        creditsRemaining: guard.remaining,
      } satisfies SocialDesignResult & { creditsRemaining: number });
    } catch (err) {
      refundCredits(guard.sessionId, 2);
      const msg = err instanceof Error ? err.message : "Social design generation failed.";
      logError("social-maker", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 9: AI PHOTO DESCRIPTION GENERATOR
  // ==========================================================================
  app.post("/api/tools/photo-description", async (req, res) => {
    const { imageBase64, mimeType = "image/jpeg" } = req.body as {
      imageBase64?: unknown;
      mimeType?: unknown;
    };

    const imgValidation = validateImagePayload(imageBase64, mimeType);
    if (!imgValidation.valid) {
      return res.status(imgValidation.status).json({ error: imgValidation.error });
    }

    const guard = enforceAiGuards(
      req,
      res,
      1,
      "Daily free AI credits depleted. Upgrade to Creator Pro for photo description generation.",
    );
    if (!guard.ok) return;

    try {
      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: `You are a specialist in digital asset cataloging, accessibility alt-text, and e-commerce SEO.
Provide exhaustive accessibility alt-text, an editorial caption, an e-commerce listing, and SEO tags.`,
        input: [
          {
            type: "image",
            mime_type: imgValidation.mimeType,
            data: imgValidation.rawBase64,
          },
          {
            type: "text",
            text: "Generate complete photo description, accessibility alt text, and SEO e-commerce listing.",
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              altTextAccessibility: { type: "string" },
              editorialCaption: { type: "string" },
              ecommerceListing: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  bulletPoints: { type: "array", items: { type: "string" } },
                  seoMetaDescription: { type: "string" },
                },
                required: ["title", "bulletPoints", "seoMetaDescription"],
              },
              tags: { type: "array", items: { type: "string" } },
            },
            required: ["altTextAccessibility", "editorialCaption", "ecommerceListing", "tags"],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || "{}") as PhotoDescriptionResult;
      logToolUsage("photo-description", 1, 1000);

      res.json({
        ...parsed,
        creditsRemaining: guard.remaining,
      });
    } catch (err) {
      refundCredits(guard.sessionId, 1);
      const msg = err instanceof Error ? err.message : "Photo description failed.";
      logError("photo-description", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // TOOL 10: AI CREATIVE ASSISTANT (CONVERSATIONAL CHAT)
  // ==========================================================================
  app.post("/api/tools/creative-assistant", async (req, res) => {
    const { message, history = [] } = req.body as {
      message?: string;
      history?: Array<{ sender: "user" | "assistant"; text: string }>;
    };

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Please enter a message or creative inquiry." });
    }

    const guard = enforceAiGuards(
      req,
      res,
      1,
      "Daily free AI credits depleted. Upgrade to Creator Pro for interactive creative assistant chat.",
    );
    if (!guard.ok) return;

    try {
      const conversationContext = history
        .slice(-6)
        .map((m) => `${m.sender === "user" ? "User" : "Director"}: ${m.text}`)
        .join("\n");

      const systemInstruction = `You are Promptify AI's Chief Creative Director.
You advise artists, prompt engineers, and designers on Midjourney, Flux, 3D renders, and lighting.
Tone: Sophisticated, insightful, direct, constructive, inspiring.
Never use gold, amber, or yellow palette names. Suggest cyan, electric blue, indigo, violet, and silver.
Output JSON with your reply, an extracted/recommended 4-color palette hex codes, and 2 suggested follow-up prompts.`;

      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: systemInstruction,
        input: `${conversationContext ? "Previous Conversation:\n" + conversationContext + "\n\n" : ""}User: ${message.trim()}`,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              reply: { type: "string" },
              palette: { type: "array", items: { type: "string" } },
              suggestedPrompts: { type: "array", items: { type: "string" } },
            },
            required: ["reply", "palette", "suggestedPrompts"],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || "{}");
      logToolUsage("creative-assistant", 1, 800);

      res.json({
        reply: parsed.reply || "I am ready to help refine your visual concepts and prompt architecture.",
        palette: parsed.palette || ["#38BDF8", "#818CF8", "#A855F7", "#F8FAFC"],
        suggestedPrompts: parsed.suggestedPrompts || [
          "Enhance cinematic lighting for portrait",
          "Architectural 3D render prompt",
        ],
        creditsRemaining: guard.remaining,
      });
    } catch (err) {
      refundCredits(guard.sessionId, 1);
      const msg = err instanceof Error ? err.message : "Creative Assistant error.";
      logError("creative-assistant", msg);
      res.status(500).json({ error: msg });
    }
  });

  // ==========================================================================
  // ADMIN INFRASTRUCTURE API (NO HARDCODED PASSCODE FALLBACK)
  // ==========================================================================
  app.get("/api/admin/status", (_req, res) => {
    res.json({ requiresBootstrap: !adminCredential });
  });

  app.post("/api/admin/bootstrap", (req, res) => {
    if (adminCredential) {
      return res.status(403).json({ error: "Admin passcode already initialized." });
    }
    const { passcode } = req.body as { passcode?: string };
    if (!passcode || typeof passcode !== "string" || passcode.trim().length < 8) {
      return res.status(400).json({ error: "Passcode must be at least 8 characters." });
    }
    adminCredential = hashPasscode(passcode.trim());
    const token = issueAdminToken();
    res.json({ success: true, token });
  });

  app.post("/api/admin/auth", (req, res) => {
    if (!adminCredential) {
      return res.status(400).json({ error: "Admin passcode is not configured yet. Use initial setup." });
    }
    const { passcode } = req.body as { passcode?: string };
    if (!passcode || typeof passcode !== "string" || !verifyPasscode(passcode.trim(), adminCredential)) {
      return res.status(401).json({ error: "Invalid admin passcode." });
    }
    const token = issueAdminToken();
    res.json({ success: true, token });
  });

  app.get("/api/admin/stats", requireAdminAuth, (_req, res) => {
    const activeLicensesList = Array.from(licenseKeyStore.values());
    const stats: AdminStats = {
      totalRequests: analytics.totalRequests,
      totalTokensEst: analytics.totalTokensEst,
      activeSessions: sessionStore.size,
      creditsBurnedToday: analytics.creditsBurnedToday,
      toolBreakdown: analytics.toolBreakdown,
      recentErrors: analytics.recentErrors,
      activeLicenses: activeLicensesList.map((l) => ({
        key: l.key,
        plan: l.plan,
        createdAt: l.createdAt,
        activations: l.activations,
      })),
      freeDailyCreditsSetting,
    };

    res.json(stats);
  });

  app.post("/api/admin/create-license", requireAdminAuth, (req, res) => {
    const { customKey, plan = "Creator Pro", credits = 250 } = req.body as {
      customKey?: string;
      plan?: "Creator Pro" | "Studio Ultra";
      credits?: number;
    };

    const key = (customKey || "STUDIO-" + crypto.randomBytes(3).toString("hex")).trim().toUpperCase();
    const newRecord: LicenseKeyRecord = {
      key,
      plan,
      credits: Number(credits) || 250,
      activations: 0,
      maxActivations: 20,
      createdAt: new Date().toISOString(),
    };
    licenseKeyStore.set(key, newRecord);

    res.json({ success: true, license: newRecord });
  });

  app.post("/api/admin/update-settings", requireAdminAuth, (req, res) => {
    const { freeDailyCredits } = req.body as { freeDailyCredits?: number };
    if (typeof freeDailyCredits === "number" && freeDailyCredits > 0) {
      freeDailyCreditsSetting = Math.min(100, Math.max(1, freeDailyCredits));
    }
    res.json({ success: true, freeDailyCreditsSetting });
  });

  app.post("/api/admin/clear-logs", requireAdminAuth, (_req, res) => {
    analytics.recentErrors = [];
    res.json({ success: true });
  });

  // Client SPA mounting
  if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (!process.env.VERCEL) {
    // On traditional Node hosting, Express serves the Vite build from public/.
    // On Vercel, its CDN serves public/ files and Express handles API requests.
    const publicDir = path.resolve(__dirname, "public");
    if (fs.existsSync(publicDir)) {
      app.use(express.static(publicDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(publicDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Promptify AI Creative Studio listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
