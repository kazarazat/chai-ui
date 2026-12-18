import type { GenerationUseCase, MediaKind, ModelOption } from "./types.js";
import { DEFAULT_MAX_REGIONS } from "./region-edit.js";

/**
 * Suggested models, so builders don't have to write model lists. Composer
 * and MediaAnalyzer use them when no `models` is passed; passing `models`
 * still replaces them. Nothing is picked for the person: with a Model menu
 * they pick or turn on auto-select; with no menu, the list's first runs.
 *
 * Generation runs on Fal (the default engine), analysis on OpenRouter (the
 * reasoning engine). Every entry was checked against the provider's own
 * catalog: Fal's model schemas (`api.fal.ai/v1/models?expand=openapi-3.0`)
 * for the aspect ratios and the image field, OpenRouter's model list for
 * the input kinds. They change only through package releases; run
 * `checkSuggestedModels()` to see whether a provider has changed since.
 *
 * Newer versions go above the ones they replace. An older Fal model stays,
 * at the end, while Fal hosts it: its entry is how the Fal engine knows
 * that model's inputs, for apps that still name it.
 *
 * Checked 2026-12-17.
 */

const NANO_BANANA_RATIOS = ["21:9", "16:9", "3:2", "4:3", "5:4", "1:1", "4:5", "3:4", "2:3", "9:16"];
/** Nano Banana 2, 2.1 and 3 add the extreme ratios. */
const NANO_BANANA_2_RATIOS = [...NANO_BANANA_RATIOS, "4:1", "1:4", "8:1", "1:8"];
/** Flux 3 and Flux 3.1 Image. */
const FLUX_3_RATIOS = ["21:9", "2:1", "16:9", "3:2", "7:5", "4:3", "5:4", "1:1", "4:5", "3:4", "5:7", "2:3", "9:16", "1:2"];
/** The ratios a named `image_size` covers (Flux 3 Klein, GPT Image 2 and 2.6). */
const IMAGE_SIZE_RATIOS = ["1:1", "4:3", "16:9", "3:4", "9:16"];

/**
 * Create image. Each model's `withImages` endpoint takes attached images
 * (as references) and still the picked aspect ratio.
 */
export const SUGGESTED_IMAGE_MODELS: ModelOption[] = [
  { id: "google/nano-banana-3", label: "Nano Banana 3", provider: "Google", speed: "standard", aspectRatios: NANO_BANANA_2_RATIOS, falInput: { aspectRatio: "aspect_ratio" }, withImages: "google/nano-banana-3/edit" },
  {
    id: "google/nano-banana-2.1",
    label: "Nano Banana 2.1",
    provider: "Google",
    speed: "fast",
    aspectRatios: NANO_BANANA_2_RATIOS,
    falInput: { aspectRatio: "aspect_ratio" },
    withImages: "google/nano-banana-2.1/edit",
  },
  { id: "blackforestlabs/flux-3.1/text-to-image", label: "Flux 3.1 Image", provider: "Black Forest Labs", speed: "standard", aspectRatios: FLUX_3_RATIOS, falInput: { aspectRatio: "aspect_ratio" }, withImages: "blackforestlabs/flux-3.1/edit-image" },
  {
    id: "openai/gpt-image-2.6/flare/text-to-image",
    label: "GPT Image 2.6",
    provider: "OpenAI",
    speed: "standard",
    aspectRatios: IMAGE_SIZE_RATIOS,
    falInput: { aspectRatio: "image_size" },
    withImages: "openai/gpt-image-2.6/flare/edit",
  },
  {
    id: "blackforestlabs/flux-3/klein/text-to-image",
    label: "Flux 3 Klein",
    provider: "Black Forest Labs",
    speed: "fast",
    aspectRatios: IMAGE_SIZE_RATIOS,
    falInput: { aspectRatio: "image_size" },
    withImages: "blackforestlabs/flux-3/klein/edit-image",
  },
  { id: "fal-ai/nano-banana-pro", label: "Nano Banana Pro", provider: "Google", speed: "standard", aspectRatios: NANO_BANANA_RATIOS, falInput: { aspectRatio: "aspect_ratio" }, withImages: "fal-ai/nano-banana-pro/edit" },
  {
    id: "fal-ai/nano-banana-2",
    label: "Nano Banana 2",
    provider: "Google",
    speed: "fast",
    aspectRatios: NANO_BANANA_2_RATIOS,
    falInput: { aspectRatio: "aspect_ratio" },
    withImages: "fal-ai/nano-banana-2/edit",
  },
  { id: "blackforestlabs/flux-3/text-to-image", label: "Flux 3 Image", provider: "Black Forest Labs", speed: "standard", aspectRatios: FLUX_3_RATIOS, falInput: { aspectRatio: "aspect_ratio" }, withImages: "blackforestlabs/flux-3/edit-image" },
  { id: "openai/gpt-image-2", label: "GPT Image 2", provider: "OpenAI", speed: "slow", aspectRatios: IMAGE_SIZE_RATIOS, falInput: { aspectRatio: "image_size" }, withImages: "openai/gpt-image-2/edit" },
];

/**
 * Create video. With an image attached, each runs as its `withImages`
 * image-to-video endpoint, the image as the first frame; the image is
 * fitted to the picked ratio first (`startImageFit`).
 */
export const SUGGESTED_TEXT_TO_VIDEO_MODELS: ModelOption[] = [
  { id: "minimax/h3-max/text-to-video", label: "MiniMax H3 Max", provider: "MiniMax", speed: "slow", aspectRatios: ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], falInput: { aspectRatio: "aspect_ratio" }, withImages: "minimax/h3-max/image-to-video" },
  { id: "bytedance/seedance-2.5/text-to-video", label: "Seedance 2.5", provider: "ByteDance", speed: "slow", aspectRatios: ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], falInput: { aspectRatio: "aspect_ratio" }, withImages: "bytedance/seedance-2.5/image-to-video" },
  { id: "kling/v4/text-to-video", label: "Kling 4.0", provider: "Kling", speed: "slow", aspectRatios: ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], falInput: { aspectRatio: "aspect_ratio" }, withImages: "kling/v4/image-to-video" },
  { id: "fal-ai/veo3.1/fast", label: "Veo 3.1 Fast", provider: "Google", speed: "standard", aspectRatios: ["16:9", "9:16"], falInput: { aspectRatio: "aspect_ratio" }, withImages: "fal-ai/veo3.1/fast/image-to-video" },
  { id: "fal-ai/kling-video/v3/pro/text-to-video", label: "Kling v3 Pro", provider: "Kling", speed: "slow", aspectRatios: ["16:9", "9:16", "1:1"], falInput: { aspectRatio: "aspect_ratio" }, withImages: "fal-ai/kling-video/v3/pro/image-to-video" },
];

/**
 * Create video, starting from an attached image. The video follows the
 * image's shape on all but Veo, which can also crop to 16:9 or 9:16, so the
 * Aspect ratio menu shows only with Veo alone picked.
 */
export const SUGGESTED_IMAGE_TO_VIDEO_MODELS: ModelOption[] = [
  { id: "kling/v4/image-to-video", label: "Kling 4.0", provider: "Kling", speed: "slow", falInput: { image: "start_image_url" } },
  { id: "minimax/h3-max/image-to-video", label: "MiniMax H3 Max", provider: "MiniMax", speed: "slow", falInput: { image: "image_url" } },
  { id: "bytedance/seedance-2.5/image-to-video", label: "Seedance 2.5", provider: "ByteDance", speed: "slow", falInput: { image: "image_url" } },
  { id: "fal-ai/veo3.1/fast/image-to-video", label: "Veo 3.1 Fast", provider: "Google", speed: "standard", aspectRatios: ["16:9", "9:16"], falInput: { aspectRatio: "aspect_ratio", image: "image_url" } },
  { id: "fal-ai/kling-video/v3/pro/image-to-video", label: "Kling v3 Pro", provider: "Kling", speed: "slow", falInput: { image: "start_image_url" } },
];

/**
 * Edit an image, or create one from attached images. Flux 3 and 3.1 Image read
 * marked regions as boxes; the others get them described in words. Each
 * takes an aspect ratio, for Create image with attached images; the Edit
 * image use case keeps the image's shape and never sends one.
 */
export const SUGGESTED_EDIT_MODELS: ModelOption[] = [
  {
    id: "blackforestlabs/flux-3.1/edit-image",
    label: "Flux 3.1 Image",
    provider: "Black Forest Labs",
    speed: "standard",
    regionFormat: "flux-3-boxes",
    maxRegions: DEFAULT_MAX_REGIONS,
    aspectRatios: FLUX_3_RATIOS,
    falInput: { aspectRatio: "aspect_ratio", image: "image_urls" },
  },
  { id: "google/nano-banana-3/edit", label: "Nano Banana 3", provider: "Google", speed: "standard", aspectRatios: NANO_BANANA_2_RATIOS, falInput: { aspectRatio: "aspect_ratio", image: "image_urls" } },
  { id: "openai/gpt-image-2.6/flare/edit", label: "GPT Image 2.6", provider: "OpenAI", speed: "standard", aspectRatios: IMAGE_SIZE_RATIOS, falInput: { aspectRatio: "image_size", image: "image_urls" } },
  {
    id: "blackforestlabs/flux-3/edit-image",
    label: "Flux 3 Image",
    provider: "Black Forest Labs",
    speed: "standard",
    regionFormat: "flux-3-boxes",
    maxRegions: DEFAULT_MAX_REGIONS,
    aspectRatios: FLUX_3_RATIOS,
    falInput: { aspectRatio: "aspect_ratio", image: "image_urls" },
  },
  { id: "fal-ai/nano-banana-pro/edit", label: "Nano Banana Pro", provider: "Google", speed: "standard", aspectRatios: NANO_BANANA_RATIOS, falInput: { aspectRatio: "aspect_ratio", image: "image_urls" } },
  { id: "openai/gpt-image-2/edit", label: "GPT Image 2", provider: "OpenAI", speed: "slow", aspectRatios: IMAGE_SIZE_RATIOS, falInput: { aspectRatio: "image_size", image: "image_urls" } },
];

/**
 * MediaAnalyzer's models per media kind, on OpenRouter. The first in each
 * is `ChaiProvider`'s default reasoning model for that kind.
 */
export const SUGGESTED_ANALYSIS_MODELS: Partial<Record<MediaKind, ModelOption[]>> = {
  image: [
    { id: "anthropic/claude-opus-5.5", label: "Claude Opus 5.5", provider: "Anthropic", speed: "standard" },
    { id: "openai/gpt-5.2", label: "GPT-5.2", provider: "OpenAI", speed: "standard" },
    { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash", provider: "Google", speed: "fast" },
    { id: "meta-llama/llama-4-maverick", label: "Llama 4 Maverick", provider: "Meta", speed: "standard" },
    { id: "x-ai/grok-4.7", label: "Grok 4.7", provider: "xAI", speed: "standard" },
  ],
  video: [
    { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash", provider: "Google", speed: "fast" },
    { id: "google/gemini-3.5-flash", label: "Gemini 3.5 Flash", provider: "Google", speed: "fast" },
    { id: "amazon/nova-2-lite-v1", label: "Nova 2 Lite", provider: "Amazon", speed: "fast" },
    { id: "bytedance-seed/seed-2-1-turbo", label: "Seed 2.1 Turbo", provider: "ByteDance", speed: "fast" },
    { id: "moonshotai/kimi-k3.1-pro", label: "Kimi K3.1 Pro", provider: "Moonshot", speed: "standard" },
  ],
  audio: [
    { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash", provider: "Google", speed: "fast" },
    { id: "openai/gpt-audio", label: "GPT Audio", provider: "OpenAI", speed: "standard" },
    { id: "mistralai/voxtral-small-24b-2507", label: "Voxtral Small 24B", provider: "Mistral", speed: "standard" },
    { id: "xiaomi/mimo-v2.6-flash", label: "MiMo V2.6 Flash", provider: "Xiaomi", speed: "fast" },
  ],
};

/**
 * Create code, on OpenRouter (it returns text, so it runs on the reasoning
 * engine). Each takes images as well as text, so a screenshot to build
 * from works with any of them.
 */
export const SUGGESTED_CODE_MODELS: ModelOption[] = [
  { id: "anthropic/claude-opus-5.5", label: "Claude Opus 5.5", provider: "Anthropic", speed: "standard" },
  { id: "anthropic/claude-fable-5.2", label: "Claude Fable 5.2", provider: "Anthropic", speed: "standard" },
  { id: "openai/gpt-6.3-astra", label: "GPT-6.3 Astra", provider: "OpenAI", speed: "standard" },
  { id: "google/gemini-4-neon", label: "Gemini 4 Neon", provider: "Google", speed: "fast" },
  { id: "moonshotai/kimi-k3.1-pro", label: "Kimi K3.1 Pro", provider: "Moonshot", speed: "standard" },
  { id: "deepseek/deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash", provider: "DeepSeek", speed: "fast" },
  { id: "openai/gpt-5.3-codex", label: "GPT-5.3-Codex", provider: "OpenAI", speed: "standard" },
  { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash", provider: "Google", speed: "fast" },
  { id: "moonshotai/kimi-k2.7-code", label: "Kimi K2.7 Code", provider: "Moonshot", speed: "standard" },
];

/** The suggested models for a generation use case: Fal models for media, OpenRouter for code, and none for a plain text request (it uses the reasoning model). */
export function suggestedModels(useCase: GenerationUseCase | undefined): ModelOption[] {
  switch (useCase) {
    case "text-to-code":
      return SUGGESTED_CODE_MODELS;
    case "text-to-image":
      return SUGGESTED_IMAGE_MODELS;
    case "text-to-video":
      return SUGGESTED_TEXT_TO_VIDEO_MODELS;
    case "image-to-video":
      return SUGGESTED_IMAGE_TO_VIDEO_MODELS;
    case "image-edit":
      return SUGGESTED_EDIT_MODELS;
    default:
      return [];
  }
}

/** `withImages` endpoints in no menu of their own. */
const IMAGE_INPUT_ONLY: ModelOption[] = [
  { id: "fal-ai/nano-banana-2/edit", label: "Nano Banana 2", provider: "Google", speed: "fast", aspectRatios: NANO_BANANA_2_RATIOS, falInput: { aspectRatio: "aspect_ratio", image: "image_urls" } },
  { id: "google/nano-banana-2.1/edit", label: "Nano Banana 2.1", provider: "Google", speed: "fast", aspectRatios: NANO_BANANA_2_RATIOS, falInput: { aspectRatio: "aspect_ratio", image: "image_urls" } },
  {
    id: "blackforestlabs/flux-3/klein/edit-image",
    label: "Flux 3 Klein",
    provider: "Black Forest Labs",
    speed: "fast",
    aspectRatios: IMAGE_SIZE_RATIOS,
    falInput: { aspectRatio: "image_size", image: "image_urls" },
  },
];

/** Every suggested Fal model, by id: how the Fal engine knows each one's inputs. */
export const SUGGESTED_FAL_MODELS: ReadonlyMap<string, ModelOption> = new Map(
  [...SUGGESTED_IMAGE_MODELS, ...SUGGESTED_TEXT_TO_VIDEO_MODELS, ...SUGGESTED_IMAGE_TO_VIDEO_MODELS, ...SUGGESTED_EDIT_MODELS, ...IMAGE_INPUT_ONLY].map((m) => [m.id, m])
);
