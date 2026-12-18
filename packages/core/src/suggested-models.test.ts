import { describe, expect, it } from "vitest";
import {
  SUGGESTED_ANALYSIS_MODELS,
  SUGGESTED_EDIT_MODELS,
  SUGGESTED_FAL_MODELS,
  SUGGESTED_IMAGE_TO_VIDEO_MODELS,
  suggestedModels,
} from "./suggested-models.js";
import { buildFalRequestBody } from "./engines/fal.js";

const image = { src: "https://x/a.png", kind: "image" as const };

describe("suggested models", () => {
  it("lists models for each generation use case, and none for text", () => {
    for (const useCase of ["text-to-image", "text-to-video", "image-to-video", "image-edit"] as const) {
      expect(suggestedModels(useCase).length).toBeGreaterThan(0);
    }
    expect(suggestedModels("text-to-text")).toEqual([]);
    expect(suggestedModels(undefined)).toEqual([]);
  });

  it("uses short labels, real ratios and says how each Fal model takes its inputs", () => {
    const all = [...SUGGESTED_FAL_MODELS.values(), ...Object.values(SUGGESTED_ANALYSIS_MODELS).flat()];
    for (const m of all) {
      expect(m.label).not.toMatch(/[()]/);
      expect(m.aspectRatios ?? []).not.toContain("auto");
    }
    for (const m of SUGGESTED_FAL_MODELS.values()) expect(m.falInput).toBeDefined();
  });

  it("points every withImages at a known model that takes images", () => {
    const withImages = [...SUGGESTED_FAL_MODELS.values()].filter((m) => m.withImages);
    expect(withImages.length).toBe(14);
    for (const m of withImages) expect(SUGGESTED_FAL_MODELS.get(m.withImages!)?.falInput?.image).toBeDefined();
  });

  it.each([
    ["fal-ai/nano-banana-pro", "fal-ai/nano-banana-pro/edit", { aspect_ratio: "4:3", image_urls: [image.src] }],
    ["fal-ai/nano-banana-2", "fal-ai/nano-banana-2/edit", { aspect_ratio: "4:3", image_urls: [image.src] }],
    ["blackforestlabs/flux-3/text-to-image", "blackforestlabs/flux-3/edit-image", { aspect_ratio: "4:3", image_urls: [image.src] }],
    ["openai/gpt-image-2", "openai/gpt-image-2/edit", { image_size: "landscape_4_3", image_urls: [image.src] }],
    ["fal-ai/kling-video/v3/pro/text-to-video", "fal-ai/kling-video/v3/pro/image-to-video", { start_image_url: image.src }],
  ])("keeps %s beside its newer version, with its inputs in the right fields", (id, withImages, fields) => {
    expect(SUGGESTED_FAL_MODELS.get(id)?.withImages).toBe(withImages);
    const ratio = SUGGESTED_FAL_MODELS.get(withImages)?.aspectRatios ? "4:3" : undefined;
    expect(buildFalRequestBody({ prompt: "p", attachments: [image], model: withImages, aspectRatio: ratio })).toEqual({ prompt: "p", ...fields });
  });

  it("puts newer versions first, and the ones they replace last", () => {
    expect((["text-to-image", "text-to-video", "image-to-video", "image-edit"] as const).map((u) => [suggestedModels(u)[0]!.id, suggestedModels(u).at(-1)!.id])).toEqual([
      ["google/nano-banana-3", "openai/gpt-image-2"],
      ["minimax/h3-max/text-to-video", "fal-ai/kling-video/v3/pro/text-to-video"],
      ["kling/v4/image-to-video", "fal-ai/kling-video/v3/pro/image-to-video"],
      ["blackforestlabs/flux-3.1/edit-image", "openai/gpt-image-2/edit"],
    ]);
  });

  it("gives edit models aspect ratios, and image-to-video only Veo's crops", () => {
    for (const m of SUGGESTED_EDIT_MODELS) expect(m.aspectRatios?.length).toBeGreaterThan(0);
    const cropping = SUGGESTED_IMAGE_TO_VIDEO_MODELS.filter((m) => m.aspectRatios);
    expect(cropping.map((m) => [m.id, m.aspectRatios])).toEqual([["fal-ai/veo3.1/fast/image-to-video", ["16:9", "9:16"]]]);
  });

  it("sends an edit model's aspect ratio in its own field", () => {
    expect(buildFalRequestBody({ prompt: "p", attachments: [image], model: "openai/gpt-image-2.6/flare/edit", aspectRatio: "16:9" })).toMatchObject({
      image_size: "landscape_16_9",
    });
    expect(buildFalRequestBody({ prompt: "p", attachments: [image], model: "google/nano-banana-3/edit", aspectRatio: "4:5" })).toMatchObject({
      aspect_ratio: "4:5",
    });
  });
});

describe("buildFalRequestBody with suggested models", () => {
  it("sends Kling its image as start_image_url", () => {
    expect(buildFalRequestBody({ prompt: "p", attachments: [image], model: "kling/v4/image-to-video" })).toEqual({
      prompt: "p",
      start_image_url: image.src,
    });
  });

  it("sends edit models every image as image_urls", () => {
    expect(buildFalRequestBody({ prompt: "p", attachments: [image], model: "google/nano-banana-3/edit" })).toEqual({
      prompt: "p",
      image_urls: [image.src],
    });
  });

  it("sends GPT Image 2.6 a named image_size", () => {
    expect(buildFalRequestBody({ prompt: "p", model: "openai/gpt-image-2.6/flare/text-to-image", aspectRatio: "16:9" })).toEqual({
      prompt: "p",
      image_size: "landscape_16_9",
    });
  });
});
