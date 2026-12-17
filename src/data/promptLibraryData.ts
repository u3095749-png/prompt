import type { PromptLibraryItem } from "../types/studio.ts";

export const PROMPT_LIBRARY_ITEMS: PromptLibraryItem[] = [
  {
    id: "lib-1",
    title: "Bioluminescent Exo-Explorer",
    category: "3D Art",
    engine: "Midjourney",
    aspectRatio: "16:9",
    tags: ["Octane", "Volumetric", "Sci-Fi", "Cybernetics"],
    likes: 1420,
    prompt:
      "A cinematic 3D render of an adventurous explorer wearing titanium-composite pressure armor standing in an ethereal bioluminescent alien forest at twilight. Iridescent sapphire flora, hovering crystal spore particles, volumetric atmospheric fog, soft cyan rim lighting illuminating silhouette details, realistic raytraced water reflections, 8k resolution, octane render, unreal engine 5 fidelity.",
    negativePrompt: "blurry, low quality, oversaturated yellow, amber, deformed limbs, watermark, artifacts",
  },
  {
    id: "lib-2",
    title: "Minimalist Floating Pavilion",
    category: "Architecture",
    engine: "Flux",
    aspectRatio: "16:9",
    tags: ["Brutalist", "Glass", "Reflections", "Minimalism"],
    likes: 980,
    prompt:
      "Modern minimalist architectural pavilion hovering above a serene black glass reflection pool under an overcast twilight sky. Monolithic dark slate slabs, seamless floor-to-ceiling glass, subtle linear LED strip lighting, diffused natural soft illumination, mist drifting across the water, clean brutalist geometry, architectural digest photography.",
    negativePrompt: "yellow lighting, warm amber tint, crowded, cluttered, noisy textures, distortion",
  },
  {
    id: "lib-3",
    title: "Editorial Titanium Cybernetic Portrait",
    category: "Photography",
    engine: "Midjourney",
    aspectRatio: "3:4",
    tags: ["Fashion", "Hasselblad", "Editorial", "Studio"],
    likes: 2150,
    prompt:
      "High-fashion editorial studio portrait of a woman with subtle brushed platinum cybernetic cranial implants and an optic visor emitting a soft ice-cyan glow. Dressed in sculpted matte-black neoprene tailoring, 85mm f/1.4 lens, dramatic Rembrandt lighting with cool cobalt fill, razor-sharp eye detail, Vogue magazine cover aesthetic.",
    negativePrompt: "cartoon, 3d render, plastic skin, distorted anatomy, warm tones, text, logo",
  },
  {
    id: "lib-4",
    title: "Geometric Prismatic Brand Monolith",
    category: "Logos & Brand",
    engine: "Universal",
    aspectRatio: "1:1",
    tags: ["Logo", "Identity", "Vector", "Modern"],
    likes: 1680,
    prompt:
      "Ultra-modern luxury technology logo symbol consisting of an interlocking geometric titanium glyph with an ice-cyan glowing core. Symmetrical negative space, beveled metallic facets, hovering against a deep obsidian black background, subtle soft ambient particle field, minimalist branding, SVG precision.",
    negativePrompt: "hand drawn, messy, gradients of yellow or red, raster artifacts, clip art",
  },
  {
    id: "lib-5",
    title: "Neon Rain Samurai Maiden",
    category: "Character & Anime",
    engine: "Stable Diffusion",
    aspectRatio: "9:16",
    tags: ["Anime", "Cyberpunk", "Illustration", "Rain"],
    likes: 1890,
    prompt:
      "Stylized anime masterpiece illustration of a cybernetic swordswoman standing under a holographic umbrella in a rainy neo-metropolis alley. Shimmering puddle reflections, electric blue and royal violet neon signs cast through rain droplets, glowing katana edge, high-detail cel shading, Makoto Shinkai aesthetic.",
    negativePrompt: "bad hands, lowres, missing fingers, yellow tint, golden glow, extra limbs",
  },
  {
    id: "lib-6",
    title: "Mechanical Tourbillon Chronograph",
    category: "Fashion Studio",
    engine: "Midjourney",
    aspectRatio: "1:1",
    tags: ["Macro", "Product", "Horology", "Titanium"],
    likes: 1340,
    prompt:
      "Extreme macro studio photography of an open-worked luxury skeleton watch movement. Brushed grade-5 titanium bridges, sapphire crystal gears, blued steel screws, sub-surface mechanical depth, soft diffused commercial lightbox illumination, pristine focus stacking, Sotheby's catalog.",
    negativePrompt: "gold accents, brass parts, dust, fingerprints, scratches, blur, low depth",
  },
  {
    id: "lib-7",
    title: "Deep Space Quantum Core Hub",
    category: "Cyberpunk",
    engine: "Flux",
    aspectRatio: "16:9",
    tags: ["Quantum", "Data", "Hologram", "Deep Space"],
    likes: 1120,
    prompt:
      "Interior view of a massive quantum supercomputer server room suspended in deep space. Racks of liquid-cooled processors emitting pulsating violet and cyan fibre-optic light paths, floating holographic data lattices, zero-gravity maintenance drones, deep spatial perspective, sci-fi concept art.",
    negativePrompt: "warm lights, amber tones, fire, low resolution, glitch, blur",
  },
  {
    id: "lib-8",
    title: "Couture Metallic Silk Motion",
    category: "Fashion Studio",
    engine: "Flux",
    aspectRatio: "3:4",
    tags: ["Textiles", "Movement", "Editorial", "High Fashion"],
    likes: 890,
    prompt:
      "High-speed flash fashion photography of a model caught in motion wearing a sculpted liquid-silver chrome gown billowing like water. Deep obsidian background, high-contrast studio strobes, crisp specular highlights tracing fluid ripples, Paris Fashion Week couture show aesthetic.",
    negativePrompt: "gold fabric, amber lighting, blurry edges, noisy grain, low shutter speed",
  },
];
