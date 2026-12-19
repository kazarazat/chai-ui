/// <reference path="./raw.d.ts" />
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import {
  CREATE_CODE_USE_CASE,
  CREATE_MUSIC_USE_CASE,
  CREATE_SPEECH_USE_CASE,
  EDIT_IMAGE_USE_CASE,
  suggestedModels,
  TEXT_USE_CASE,
  type ComposerAttachment,
  type ComposerSubmitPayload,
  type ComposerUseCase,
  type EditRegion,
  type ModelOption,
} from "@chai-ui/core";
import { wcagViolations } from "./axe.js";
import { controlled, type Render } from "./render.js";
import shadcnTheme from "../src/themes/shadcn.css?raw";

/** React-shaped Composer props; the Vue side maps the `on…Change` ones to `v-model` events. */
export type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (payload: ComposerSubmitPayload) => void;
} & Record<string, unknown>;

const IMAGE = { kind: "image" as const, label: "Image" };
const VIDEO = { kind: "video" as const, label: "Video" };
const MODELS: ModelOption[] = [
  { id: "fal/fast", label: "Fast Image", provider: "fal", speed: "fast" },
  { id: "fal/pro", label: "Pro Image", provider: "fal", speed: "standard" },
];
const SQUARE_WIDE: ModelOption = { id: "fal/sw", label: "Square and wide", provider: "fal", speed: "fast", aspectRatios: ["1:1", "16:9"] };
const WIDE_TALL: ModelOption = { id: "fal/wt", label: "Wide and tall", provider: "fal", speed: "fast", aspectRatios: ["16:9", "9:16"] };
const OWN_SHAPE: ModelOption = { id: "fal/own", label: "Own shape", provider: "fal", speed: "fast" };
const svg = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#09f"/></svg>')}`;
const fileInput = () => document.querySelector<HTMLInputElement>('.chai-composer input[type="file"]')!;
const file = (name: string, type: string) => new File(["x"], name, { type });
const region = (number: number): EditRegion => ({
  id: `r${number}`,
  number,
  box: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 },
  prompt: `change ${number}`,
});

export function composerContract(render: Render<ComposerProps>) {
  /**
   * A Composer whose parent holds its prompt text (and, with `holdAttachments`,
   * its attachments), as an app would. Pickers only show with somewhere for a
   * pick to go, so they get handlers.
   */
  const harness = (props: Record<string, unknown> = {}, { holdAttachments = false, holdModel = false } = {}) =>
    controlled<ComposerProps>(
      render,
      {
        value: "",
        onChange: () => {},
        onSubmit: () => {},
        onModelChange: () => {},
        onModelIdsChange: () => {},
        onAspectRatioChange: () => {},
        ...(holdAttachments && { attachments: [], onAttachmentsChange: () => {} }),
        ...props,
      },
      {
        onChange: "value",
        ...(holdAttachments && { onAttachmentsChange: "attachments" as const }),
        ...(holdModel && { onModelChange: "modelId" as const }),
      }
    );

  describe("Composer", () => {
    it("won't submit an attachment without a prompt, for any use case", async () => {
      for (const useCase of [null, IMAGE, VIDEO]) {
        const onSubmit = vi.fn();
        // No Model menu (`models: []`), so a pick isn't what holds submit back.
        const screen = harness({ onSubmit, useCase, models: [] }, { holdAttachments: true });
        await userEvent.upload(fileInput(), file("photo.png", "image/png"));
        await expect.poll(() => document.querySelector(".chai-composer__thumb")).not.toBeNull();
        await screen.getByRole("button", { name: "Submit" }).click();
        expect(onSubmit).not.toHaveBeenCalled();
        await userEvent.fill(screen.getByRole("textbox"), "make it blue");
        await screen.getByRole("button", { name: "Submit" }).click();
        expect(onSubmit).toHaveBeenCalledOnce();
        screen.unmount();
      }
    });

    it("submits the typed prompt as a text request when no use case is picked", async () => {
      const onSubmit = vi.fn();
      const screen = harness({ onSubmit });
      await userEvent.fill(screen.getByRole("textbox"), "a red mug");
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          value: "a red mug",
          useCase: TEXT_USE_CASE,
          modelId: null,
          autoSelectModel: false,
          selections: [{ useCase: TEXT_USE_CASE, modelIds: [], models: [] }],
        })
      );
    });

    it("sends the picked model and the offered models", async () => {
      const onSubmit = vi.fn();
      const screen = harness({ value: "a mug", useCase: IMAGE, models: MODELS, modelId: "fal/pro", onSubmit });
      await expect.element(screen.getByText("Pro Image")).toBeVisible();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit.mock.calls[0]![0].selections).toEqual([{ useCase: IMAGE, modelIds: ["fal/pro"], models: MODELS }]);
    });

    it("turning auto-select on clears the pick and reads Auto-select until routing picks", async () => {
      const onModelChange = vi.fn();
      const screen = harness({ value: "a mug", useCase: IMAGE, models: MODELS, modelId: "fal/pro", autoSelectModel: false, onModelChange });
      await screen.rerender({ autoSelectModel: true });
      await expect.poll(() => onModelChange.mock.calls).toEqual([[null]]);
      await screen.rerender({ modelId: null });
      await expect.element(screen.getByText("Auto-select")).toBeVisible();
    });

    it("turning auto-select off leaves the pick alone", async () => {
      const onModelChange = vi.fn();
      const screen = harness({ value: "a mug", useCase: IMAGE, models: MODELS, modelId: "fal/pro", autoSelectModel: true, onModelChange });
      await screen.rerender({ autoSelectModel: false });
      await expect.element(screen.getByText("Pro Image")).toBeVisible();
      expect(onModelChange).not.toHaveBeenCalled();
    });

    it("removes a single picked use case from its chip with onClearUseCase", async () => {
      const onClearUseCase = vi.fn();
      const screen = harness({ useCase: IMAGE, onClearUseCase });
      await screen.getByText("Image", { exact: true }).hover();
      await screen.getByRole("button", { name: "Remove Image" }).click();
      expect(onClearUseCase).toHaveBeenCalledTimes(1);
    });

    it("shows a use-case chip without a remove button when it can't be removed", async () => {
      const screen = harness({ useCase: IMAGE });
      await expect.element(screen.getByText("Image", { exact: true })).toBeVisible();
      await expect.element(screen.getByRole("button", { name: "Remove Image" })).not.toBeInTheDocument();
    });

    it("shows a stop button while submitting, wired to onAbort", async () => {
      const onAbort = vi.fn();
      const screen = harness({ value: "a mug", submitting: true, onAbort });
      await screen.getByRole("button", { name: "Stop" }).click();
      expect(onAbort).toHaveBeenCalledTimes(1);
    });

    it("shows a failed submit's message and retries with the same payload", async () => {
      const onSubmit = vi.fn();
      const screen = harness({ value: "a mug", submitError: "The model timed out.", onSubmit });
      await expect.element(screen.getByRole("alert")).toHaveTextContent("The model timed out.");
      await screen.getByRole("button", { name: "Retry" }).click();
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ value: "a mug" }));
    });
  });

  describe("Composer prompt optimization", () => {
    /** An app whose Enhance rewrites the prompt to `rewrite` after a moment. */
    function enhancing(rewrite: string, onEvent?: (e: unknown) => void) {
      const screen = harness({
        value: "a mug",
        enhancing: false,
        onEvent,
        onEnhance: () => {
          screen.rerender({ enhancing: true });
          setTimeout(() => screen.rerender({ value: rewrite, enhancing: false }), 20);
        },
      });
      return screen;
    }

    it("optimize then undo restores the original prompt, and reports both", async () => {
      const rewrite = "a red ceramic mug on oak, ".repeat(12); // past the reveal's length cap, so no animation
      const onEvent = vi.fn();
      const screen = enhancing(rewrite, onEvent);
      await screen.getByRole("button", { name: "Optimize prompt" }).click();
      await expect.element(screen.getByRole("textbox")).toHaveValue(rewrite);
      await screen.getByRole("button", { name: "Revert to original prompt" }).click();
      await expect.element(screen.getByRole("textbox")).toHaveValue("a mug");
      await expect.element(screen.getByRole("button", { name: "Optimize prompt" })).toBeVisible();
      expect(onEvent.mock.calls.map((call) => call[0])).toEqual([
        { name: "chai_composer_enhance_clicked", properties: { field: "prompt", prompt_length: 5 } },
        { name: "chai_composer_enhance_reverted", properties: { field: "prompt" } },
      ]);
    });

    it("reveals a short rewrite, then undo restores the original", async () => {
      const screen = enhancing("a red ceramic mug on oak");
      await screen.getByRole("button", { name: "Optimize prompt" }).click();
      // While the rewrite is revealed, a decorative copy paints the text in.
      await expect.poll(() => document.querySelector(".chai-composer__reveal")).not.toBeNull();
      await expect.poll(() => document.querySelector(".chai-composer__reveal")).toBeNull();
      await expect.element(screen.getByRole("textbox")).toHaveValue("a red ceramic mug on oak");
      await screen.getByRole("button", { name: "Revert to original prompt" }).click();
      await expect.element(screen.getByRole("textbox")).toHaveValue("a mug");
    });
  });

  describe("Composer voice input", () => {
    /** A recorder that hands over one chunk when stopped, so no real microphone is needed. */
    class FakeRecorder {
      static isTypeSupported = () => true;
      state = "inactive";
      mimeType = "audio/webm";
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.ondataavailable?.({ data: new Blob(["sound"], { type: "audio/webm" }) });
        this.onstop?.();
      }
    }
    const fakeStream = { getTracks: () => [{ stop() {} }] };
    function stubMic(getUserMedia: () => Promise<unknown> = async () => fakeStream) {
      vi.stubGlobal("MediaRecorder", FakeRecorder);
      vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(getUserMedia as never);
    }
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it("puts className and style on the root, so a builder can size the bar", async () => {
      harness({ className: "my-bar", style: { maxWidth: "720px" } });
      const root = document.querySelector<HTMLElement>(".chai-composer")!;
      await expect.element(root).toBeInTheDocument();
      expect(root.classList.contains("chai-composer")).toBe(true);
      expect(root.classList.contains("my-bar")).toBe(true);
      expect(root.style.maxWidth).toBe("720px");
    });

    it("shows no mic unless voiceInput is set", async () => {
      harness();
      await expect.element(document.querySelector(".chai-composer")!).toBeInTheDocument();
      expect(document.querySelector(".chai-composer__voice")).toBeNull();
    });

    it("records, transcribes, and adds the transcript to the prompt without submitting", async () => {
      stubMic();
      const onSubmit = vi.fn();
      const onEvent = vi.fn();
      const transcribe = vi.fn().mockResolvedValue("on an oak table");
      const screen = harness({ value: "a red mug", onSubmit, voiceInput: { transcribe }, onEvent });
      await screen.getByRole("button", { name: "Start voice input" }).click();
      await expect.element(screen.getByRole("status")).toHaveTextContent("Recording");
      // While recording: a waveform stands in for the prompt, and there's no submit.
      expect(document.querySelector(".chai-composer__waveform")).not.toBeNull();
      await expect.element(screen.getByRole("button", { name: "Submit" })).not.toBeInTheDocument();
      await screen.getByRole("button", { name: "Stop recording and transcribe" }).click();
      await expect.element(screen.getByRole("textbox")).toHaveValue("a red mug on an oak table");
      await expect.element(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument();
      expect(transcribe).toHaveBeenCalledWith(expect.objectContaining({ kind: "audio" }), expect.anything());
      expect(onSubmit).not.toHaveBeenCalled();
      await expect.element(screen.getByRole("button", { name: "Start voice input" })).toBeVisible();
      expect(onEvent).toHaveBeenCalledWith({ name: "chai_composer_voice_started", properties: {} });
    });

    it("fills an empty prompt with the transcript alone", async () => {
      stubMic();
      const screen = harness({ voiceInput: { transcribe: vi.fn().mockResolvedValue("a red mug") } });
      await screen.getByRole("button", { name: "Start voice input" }).click();
      await screen.getByRole("button", { name: "Stop recording and transcribe" }).click();
      await expect.element(screen.getByRole("textbox")).toHaveValue("a red mug");
    });

    it("Escape discards a recording, and a click while transcribing cancels it", async () => {
      stubMic();
      const transcribe = vi.fn(
        (_clip: unknown, { signal }: { signal: AbortSignal }) =>
          new Promise<string>((_, reject) => signal.addEventListener("abort", () => reject(new DOMException("x", "AbortError"))))
      );
      const screen = harness({ value: "a mug", voiceInput: { transcribe } });
      await screen.getByRole("button", { name: "Start voice input" }).click();
      await expect.element(screen.getByRole("button", { name: "Stop recording and transcribe" })).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await expect.element(screen.getByRole("button", { name: "Start voice input" })).toBeVisible();
      expect(transcribe).not.toHaveBeenCalled();

      await screen.getByRole("button", { name: "Start voice input" }).click();
      await screen.getByRole("button", { name: "Stop recording and transcribe" }).click();
      await screen.getByRole("button", { name: "Cancel transcription" }).click();
      await expect.element(screen.getByRole("button", { name: "Start voice input" })).toBeVisible();
      await expect.element(screen.getByRole("textbox")).toHaveValue("a mug");
    });

    it("explains a blocked microphone inline", async () => {
      stubMic(() => Promise.reject(Object.assign(new Error("denied"), { name: "NotAllowedError" })));
      const screen = harness({ voiceInput: { transcribe: vi.fn() } });
      await screen.getByRole("button", { name: "Start voice input" }).click();
      await expect.element(screen.getByRole("alert")).toHaveTextContent(/Microphone access is blocked/);
    });

    it("in a world, adds the transcript to the field the person was last in", async () => {
      stubMic();
      const world = { kind: "world" as const, label: "World" };
      const transcribe = vi.fn().mockResolvedValueOnce("with vines").mockResolvedValueOnce("and a parrot");
      const screen = controlled<ComposerProps>(
        render,
        { value: "a temple", onChange: () => {}, onSubmit: () => {}, useCase: world, models: [], character: "", onCharacterChange: () => {}, voiceInput: { transcribe } },
        { onChange: "value", onCharacterChange: "character" }
      );
      // Environment by default.
      await screen.getByRole("button", { name: "Start voice input" }).click();
      await screen.getByRole("button", { name: "Stop recording and transcribe" }).click();
      await expect.element(screen.getByRole("textbox", { name: "Environment (required)" })).toHaveValue("a temple with vines");
      // Then the character, once the person has been in that field.
      await screen.getByRole("textbox", { name: "Character (optional)" }).click();
      await screen.getByRole("button", { name: "Start voice input" }).click();
      await screen.getByRole("button", { name: "Stop recording and transcribe" }).click();
      await expect.element(screen.getByRole("textbox", { name: "Character (optional)" })).toHaveValue("and a parrot");
      await expect.element(screen.getByRole("textbox", { name: "Environment (required)" })).toHaveValue("a temple with vines");
    });

    it("has no WCAG violations while recording", async () => {
      stubMic();
      const screen = harness({ voiceInput: { transcribe: vi.fn() } });
      await screen.getByRole("button", { name: "Start voice input" }).click();
      await expect.element(screen.getByRole("button", { name: "Stop recording and transcribe" })).toBeVisible();
      expect(await wcagViolations(document.querySelector(".chai-composer")!)).toEqual([]);
    });
  });

  describe("Composer creating a world", () => {
    const WORLD = { kind: "world" as const, label: "World" };
    const LINGBOT: ModelOption = { id: "lingbot", label: "LingBot-World", provider: "p", speed: "fast", frameRates: [16, 24] };

    it("takes an environment and a character, and needs the environment", async () => {
      const onSubmit = vi.fn();
      const screen = controlled<ComposerProps>(
        render,
        { value: "", onChange: () => {}, onSubmit, useCase: WORLD, models: [], character: "", onCharacterChange: () => {} },
        { onChange: "value", onCharacterChange: "character" }
      );
      await userEvent.fill(screen.getByRole("textbox", { name: "Character (optional)" }), "a blue parrot");
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).not.toHaveBeenCalled();
      // Says why, tied to the environment field.
      await expect
        .element(screen.getByRole("textbox", { name: "Environment (required)" }))
        .toHaveAccessibleDescription("Add an environment to create a world");
      await userEvent.fill(screen.getByRole("textbox", { name: "Environment (required)" }), "a rainforest temple");
      await expect.element(screen.getByText("Add an environment to create a world")).not.toBeInTheDocument();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ value: "a rainforest temple", character: "a blue parrot", useCase: WORLD, frameRate: null })
      );
    });

    it("enhances each field on its own, and tells the handler which", async () => {
      const onEnhance = vi.fn();
      const screen = harness({ value: "a temple", useCase: WORLD, models: [], character: "a parrot", onCharacterChange: () => {}, onEnhance });
      await screen.getByRole("button", { name: "Optimize character" }).click();
      expect(onEnhance).toHaveBeenCalledWith("a parrot", "character", undefined);
      await screen.getByRole("button", { name: "Optimize environment" }).click();
      expect(onEnhance).toHaveBeenCalledWith("a temple", "environment", undefined);
    });

    it("tells Enhance it's a text request when no use case is picked", async () => {
      const onEnhance = vi.fn();
      const screen = harness({ value: "what is a mug", onEnhance });
      await screen.getByRole("button", { name: "Optimize prompt" }).click();
      expect(onEnhance).toHaveBeenCalledWith("what is a mug", "prompt", "text-to-text");
    });

    it("offers the models' frame rates and sends the pick", async () => {
      const onSubmit = vi.fn();
      const screen = controlled<ComposerProps>(
        render,
        { value: "a city", onChange: () => {}, onSubmit, useCase: WORLD, models: [LINGBOT], modelId: "lingbot", frameRate: null, onFrameRateChange: () => {} },
        { onFrameRateChange: "frameRate" }
      );
      await screen.getByText("Frame rate").click();
      await screen.getByRole("button", { name: "24fps" }).click();
      await expect.element(screen.getByRole("button", { name: "24fps", expanded: false })).toBeVisible();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ frameRate: 24 }));
    });

    it("shows Create speech and Create music in their own group, under a divider, when listed", async () => {
      const onAttachMenuSelect = vi.fn();
      const screen = harness({ onAttachMenuSelect, attachMenuActions: ["create-image", "edit-image", "create-speech", "create-music"] });
      await screen.getByRole("button", { name: "Add media" }).click();
      await expect.element(screen.getByRole("menuitem", { name: "Create speech" })).toBeVisible();
      await expect.element(screen.getByRole("menuitem", { name: "Create music" })).toBeVisible();
      // Visual | audio: one divider, between Edit image and Create speech.
      expect(document.querySelectorAll(".chai-composer__attach-menu-divider")).toHaveLength(1);
      await screen.getByRole("menuitem", { name: "Create music" }).click();
      expect(onAttachMenuSelect).toHaveBeenCalledWith("create-music");
    });

    it("offers the picked speech model's voices, in sections when grouped, and sends the pick", async () => {
      const KOKORO: ModelOption = {
        id: "kokoro",
        label: "Kokoro",
        provider: "p",
        speed: "fast",
        voices: [
          { value: "af_heart", label: "Heart", group: "Female" },
          { value: "am_adam", label: "Adam", group: "Male" },
        ],
      };
      const onSubmit = vi.fn();
      const screen = controlled<ComposerProps>(
        render,
        { value: "Welcome back", onChange: () => {}, onSubmit, useCase: CREATE_SPEECH_USE_CASE, models: [KOKORO], modelId: "kokoro", onModelChange: () => {}, speechVoice: null, onSpeechVoiceChange: () => {} },
        { onSpeechVoiceChange: "speechVoice" }
      );
      await screen.getByRole("button", { name: "Voice", exact: true }).click();
      await expect.element(screen.getByText("Female", { exact: true })).toBeVisible();
      await expect.element(screen.getByText("Male", { exact: true })).toBeVisible();
      await screen.getByRole("button", { name: "Adam" }).click();
      await expect.element(screen.getByRole("button", { name: "Adam", expanded: false })).toBeVisible();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ speechVoice: "am_adam" }));
    });

    it("lists ungrouped voices as one plain list", async () => {
      const XAI: ModelOption = { id: "xai", label: "xAI", provider: "p", speed: "fast", voices: [{ value: "eve", label: "Eve" }, { value: "leo", label: "Leo" }] };
      const screen = harness({ value: "Hi", useCase: CREATE_SPEECH_USE_CASE, models: [XAI], modelId: "xai", speechVoice: null, onSpeechVoiceChange: () => {} });
      await screen.getByRole("button", { name: "Voice", exact: true }).click();
      await expect.element(screen.getByRole("button", { name: "Leo" })).toBeVisible();
      expect(document.querySelectorAll(".chai-search-menu__section-label")).toHaveLength(0);
    });

    it("offers the picked music model's genres, several at once, and sends them", async () => {
      const LYRIA: ModelOption = { id: "lyria", label: "Lyria", provider: "p", speed: "fast", genres: [{ value: "lo-fi", label: "Lo-fi" }, { value: "jazz", label: "Jazz" }] };
      const onSubmit = vi.fn();
      const screen = controlled<ComposerProps>(
        render,
        { value: "a rainy night", onChange: () => {}, onSubmit, useCase: CREATE_MUSIC_USE_CASE, models: [LYRIA], modelId: "lyria", onModelChange: () => {}, genres: [], onGenresChange: () => {} },
        { onGenresChange: "genres" }
      );
      await screen.getByRole("button", { name: "Genre", exact: true }).click();
      await screen.getByRole("button", { name: "Lo-fi" }).click();
      await screen.getByRole("button", { name: "Jazz" }).click();
      await expect.element(screen.getByRole("button", { name: "2 genres" })).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ genres: ["lo-fi", "jazz"] }));
    });

    it("offers Create code's Language menu, sends the picked language, and Auto clears it", async () => {
      const onSubmit = vi.fn();
      const screen = controlled<ComposerProps>(
        render,
        { value: "a todo list", onChange: () => {}, onSubmit, useCase: CREATE_CODE_USE_CASE, autoSelectModel: true, onModelChange: () => {}, codeLanguage: null, onCodeLanguageChange: () => {} },
        { onCodeLanguageChange: "codeLanguage" }
      );
      await expect.element(screen.getByRole("textbox", { name: "Describe the code to create" })).toBeInTheDocument();
      await screen.getByRole("button", { name: "Language (auto)", exact: true }).click();
      await screen.getByRole("button", { name: "Rust", exact: true }).click();
      await expect.element(screen.getByRole("button", { name: "Rust", expanded: false })).toBeVisible();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ codeLanguage: "Rust" }));

      await screen.getByRole("button", { name: "Rust", expanded: false }).click();
      await screen.getByRole("button", { name: "Auto", exact: true }).click();
      await expect.element(screen.getByRole("button", { name: "Language (auto)", expanded: false })).toBeVisible();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ codeLanguage: null }));
    });

    it("has no WCAG violations", async () => {
      harness({ value: "a temple", useCase: WORLD, models: [], character: "", onCharacterChange: () => {}, onEnhance: () => {} });
      expect(await wcagViolations(document.querySelector(".chai-composer")!)).toEqual([]);
    });
  });

  describe("Composer editing an image", () => {
    const photo = { id: "a1", src: "data:image/png;base64,AAA", kind: "image" as const };

    it("asks for an image first, and won't submit without one", async () => {
      const onSubmit = vi.fn();
      const screen = harness({ useCase: EDIT_IMAGE_USE_CASE, value: "make it night", onSubmit });
      await expect.element(screen.getByRole("textbox", { name: "Attach an image to edit" })).toBeInTheDocument();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("submits regions without a whole-image prompt, and hides aspect ratio", async () => {
      const onSubmit = vi.fn();
      const screen = harness({
        useCase: EDIT_IMAGE_USE_CASE,
        attachments: [photo],
        regions: [region(1)],
        modelId: suggestedModels("image-edit")[0]!.id,
        aspectRatios: [{ value: "1:1", label: "1:1" }],
        onSubmit,
      });
      await expect.element(screen.getByRole("textbox", { name: /whole image/ })).toBeInTheDocument();
      await expect.element(screen.getByText("Aspect ratio")).not.toBeInTheDocument();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit.mock.calls[0]![0].regions).toEqual([region(1)]);
    });

    it("needs a prompt or a region", async () => {
      const onSubmit = vi.fn();
      const screen = harness({ useCase: EDIT_IMAGE_USE_CASE, attachments: [photo], onSubmit });
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("shows a chip per region and removes a region from its chip", async () => {
      const onRegionsChange = vi.fn();
      const screen = harness({ useCase: EDIT_IMAGE_USE_CASE, attachments: [photo], regions: [region(1), region(2)], onRegionsChange });
      await expect.element(screen.getByText("Region 2")).toBeVisible();
      // The remove button appears on hover, as with the use-case chip.
      await screen.getByText("Region 1").hover();
      await screen.getByRole("button", { name: "Remove Region 1" }).click();
      expect(onRegionsChange).toHaveBeenCalledWith([region(2)]);
    });

    it("shows no region chips outside an edit", async () => {
      const screen = harness({ useCase: IMAGE, regions: [region(1)] });
      await expect.element(screen.getByText("Region 1")).not.toBeInTheDocument();
    });

    it("a new image replaces the one being edited", async () => {
      const onAttachmentsChange = vi.fn();
      harness(
        { useCase: EDIT_IMAGE_USE_CASE, attachments: [{ id: "old", src: "data:image/png;base64,old", kind: "image", name: "old.png" }], onAttachmentsChange },
        { holdAttachments: true }
      );
      // One image at a time: the picker takes a single image file.
      expect(fileInput().multiple).toBe(false);
      expect(fileInput().accept).toBe("image/*");
      await userEvent.upload(fileInput(), file("new.png", "image/png"));
      await expect.poll(() => onAttachmentsChange.mock.calls.at(-1)?.[0].map((a: ComposerAttachment) => a.name)).toEqual(["new.png"]);
    });

    it("reports a file that isn't an image and keeps the current one", async () => {
      const onUnsupportedFile = vi.fn();
      const onAttachmentsChange = vi.fn();
      harness({
        useCase: EDIT_IMAGE_USE_CASE,
        attachments: [{ id: "old", src: "data:image/png;base64,old", kind: "image", name: "old.png" }],
        onAttachmentsChange,
        onUnsupportedFile,
      });
      await userEvent.upload(fileInput(), file("clip.mp4", "video/mp4"));
      await expect.poll(() => onUnsupportedFile.mock.calls).toEqual([["clip.mp4"]]);
      expect(onAttachmentsChange).not.toHaveBeenCalled();
    });
  });

  describe("Composer analytics events", () => {
    it("reports what the person does through onEvent, with lengths and counts but no prompt text", async () => {
      const onEvent = vi.fn();
      const screen = harness(
        {
          value: "a red mug",
          useCase: IMAGE,
          models: [SQUARE_WIDE, WIDE_TALL],
          aspectRatio: "16:9",
          onEnhance: () => {},
          onClearUseCase: () => {},
          onAttachMenuSelect: () => {},
          onEvent,
        },
        { holdModel: true }
      );
      await screen.getByText("Select model").click();
      await screen.getByRole("button", { name: "Square and wide" }).click();
      await screen.getByRole("button", { name: "16:9", expanded: false }).click();
      await screen.getByRole("button", { name: "1:1" }).click();
      await screen.getByRole("button", { name: "Optimize prompt" }).click();
      await screen.getByRole("button", { name: "Add media" }).click();
      await screen.getByRole("menuitem", { name: "Create video" }).click();
      await screen.getByRole("button", { name: "Submit" }).click();
      await screen.getByText("Image", { exact: true }).hover();
      await screen.getByRole("button", { name: "Remove Image" }).click();

      expect(onEvent.mock.calls.map((c) => c[0])).toEqual([
        { name: "chai_composer_model_picked", properties: { use_case: "image", model_id: "fal/sw" } },
        { name: "chai_composer_option_picked", properties: { option: "aspect_ratio", value: "1:1" } },
        { name: "chai_composer_enhance_clicked", properties: { field: "prompt", prompt_length: 9 } },
        { name: "chai_composer_use_case_picked", properties: { action: "create-video" } },
        {
          name: "chai_composer_submitted",
          properties: { use_cases: "image", model_count: 1, auto_select: false, aspect_ratio: "16:9", attachment_count: 0, prompt_length: 9, retry: false },
        },
        { name: "chai_composer_use_case_removed", properties: { use_case: "image" } },
      ]);
      expect(JSON.stringify(onEvent.mock.calls)).not.toContain("a red mug");
    });

    it("names Create code text:code in a model pick and a submit, apart from a plain text prompt", async () => {
      const onEvent = vi.fn();
      const screen = harness(
        { value: "a todo list", useCase: CREATE_CODE_USE_CASE, models: [{ id: "code/a", label: "Code A", provider: "or", speed: "fast" }], onEvent },
        { holdModel: true }
      );
      await screen.getByText("Select model").click();
      await screen.getByRole("button", { name: "Code A" }).click();
      await screen.getByRole("button", { name: "Submit" }).click();
      const events = onEvent.mock.calls.map((c) => c[0]);
      expect(events[0]).toEqual({ name: "chai_composer_model_picked", properties: { use_case: "text:code", model_id: "code/a" } });
      expect(events.find((e) => e.name === "chai_composer_submitted")?.properties.use_cases).toBe("text:code");
    });

    it("reports Stop, and not Add media as a use-case pick", async () => {
      const onEvent = vi.fn();
      const screen = harness({ value: "a mug", submitting: true, onAbort: () => {}, onAttachMenuSelect: () => {}, onAttachmentsChange: () => {}, onEvent });
      await screen.getByRole("button", { name: "Stop" }).click();
      await screen.getByRole("button", { name: "Add media" }).click();
      await screen.getByRole("menuitem", { name: "Add media" }).click();
      expect(onEvent.mock.calls.map((c) => c[0].name)).toEqual(["chai_composer_stopped"]);
    });
  });

  describe("Composer attach menu", () => {
    it("opens, lists the actions, reports a pick and closes", async () => {
      const onAttachMenuSelect = vi.fn();
      const screen = harness({ onAttachMenuSelect, onAttachmentsChange: () => {} });
      await screen.getByRole("button", { name: "Add media" }).click();
      for (const item of ["Add media", "Create image", "Create video", "Edit image", "Create code"]) {
        await expect.element(screen.getByRole("menuitem", { name: item })).toBeVisible();
      }
      await screen.getByRole("menuitem", { name: "Create video" }).click();
      expect(onAttachMenuSelect).toHaveBeenCalledWith("create-video");
      await expect.element(screen.getByRole("menu")).not.toBeInTheDocument();
    });

    it("works by keyboard: focus moves in, arrow keys move, and Escape or a pick returns it", async () => {
      const onAttachMenuSelect = vi.fn();
      const screen = harness({ onAttachMenuSelect, onAttachmentsChange: () => {} });
      const item = (name: string) => screen.getByRole("menuitem", { name });
      const trigger = () => screen.getByRole("button", { name: "Add media" });
      (trigger().element() as HTMLElement).focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect.element(item("Add media")).toHaveFocus();
      await userEvent.keyboard("{ArrowDown}");
      await expect.element(item("Create image")).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await expect.element(screen.getByRole("menu")).not.toBeInTheDocument();
      await expect.element(trigger()).toHaveFocus();

      await userEvent.keyboard("{Enter}");
      await expect.element(item("Add media")).toHaveFocus();
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(onAttachMenuSelect).toHaveBeenCalledWith("create-video");
      await expect.element(trigger()).toHaveFocus();

      // Tab leaves the menu and closes it.
      await userEvent.keyboard("{Enter}");
      await expect.element(item("Add media")).toHaveFocus();
      await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
      await expect.element(screen.getByRole("menu")).not.toBeInTheDocument();
      await expect.element(screen.getByRole("textbox")).toHaveFocus();
    });

    it("returns focus to the + button after picking one of your own items", async () => {
      const onSelect = vi.fn();
      const screen = harness({ extraMenuItems: [{ id: "mine", label: "My item", onSelect }] });
      await screen.getByRole("button", { name: "Add" }).click();
      await userEvent.keyboard("{Enter}");
      expect(onSelect).toHaveBeenCalledTimes(1);
      await expect.element(screen.getByRole("button", { name: "Add" })).toHaveFocus();
    });

    it("closes on Escape and on a click outside", async () => {
      // No text of its own: the screen's queries find the page partly by its text.
      const outside = document.body.appendChild(Object.assign(document.createElement("button"), { ariaLabel: "Outside" }));
      outside.style.cssText = "width: 24px; height: 24px";
      try {
        const screen = harness({ onAttachMenuSelect: () => {} });
        await screen.getByRole("button", { name: "Add media" }).click();
        await userEvent.keyboard("{Escape}");
        await expect.element(screen.getByRole("menu")).not.toBeInTheDocument();

        await screen.getByRole("button", { name: "Add media" }).click();
        await expect.element(screen.getByRole("button", { name: "Close attach menu" })).toBeVisible();
        await userEvent.click(outside);
        await expect.element(screen.getByRole("menu")).not.toBeInTheDocument();
      } finally {
        outside.remove();
      }
    });

    it("hides the + menu when nothing in it is wired, and shows only the items asked for", async () => {
      const bare = harness();
      await expect.element(bare.getByRole("button", { name: "Add media" })).not.toBeInTheDocument();
      bare.unmount();

      const narrowed = harness({ onAttachMenuSelect: () => {}, onAttachmentsChange: () => {}, attachMenuActions: ["add-media", "edit-image"] });
      await narrowed.getByRole("button", { name: "Add media" }).click();
      await expect.element(narrowed.getByRole("menuitem", { name: "Edit image" })).toBeVisible();
      await expect.element(narrowed.getByRole("menuitem", { name: "Create video" })).not.toBeInTheDocument();
    });

    it("opens its menus the way menuPlacement says", async () => {
      for (const placement of ["above", "below"] as const) {
        const screen = harness({ onAttachMenuSelect: () => {}, menuPlacement: placement, models: MODELS });
        await screen.getByRole("button", { name: "Add media" }).click();
        const opensAbove = (el: Element | null) => el!.className.includes("--above");
        expect(opensAbove(document.querySelector(".chai-composer__attach-menu"))).toBe(placement === "above");
        await userEvent.keyboard("{Escape}");
        await screen.getByRole("button", { name: "Select model" }).click();
        expect(opensAbove(document.querySelector(".chai-search-menu__panel"))).toBe(placement === "above");
        screen.unmount();
      }
    });

    it("shows Create world only when attachMenuActions lists it", async () => {
      const onAttachMenuSelect = vi.fn();
      const defaults = harness({ onAttachMenuSelect });
      await defaults.getByRole("button", { name: "Add media" }).click();
      await expect.element(defaults.getByRole("menuitem", { name: "Create video" })).toBeVisible();
      await expect.element(defaults.getByRole("menuitem", { name: "Create world" })).not.toBeInTheDocument();
      defaults.unmount();

      const screen = harness({ onAttachMenuSelect, attachMenuActions: ["create-image", "create-world"] });
      await screen.getByRole("button", { name: "Add media" }).click();
      await screen.getByRole("menuitem", { name: "Create world" }).click();
      expect(onAttachMenuSelect).toHaveBeenCalledWith("create-world");
    });
  });

  describe("Composer attachments", () => {
    it("reads picked files by kind and reports unsupported ones", async () => {
      const onUnsupportedFile = vi.fn();
      const onEvent = vi.fn();
      const screen = harness({ onUnsupportedFile, onEvent }, { holdAttachments: true });
      await userEvent.upload(fileInput(), [file("photo.png", "image/png"), file("clip.mp4", "video/mp4"), file("notes.txt", "text/plain")]);
      await expect.element(screen.getByRole("button", { name: "Remove attachment" }).nth(1)).toBeInTheDocument();
      expect(onUnsupportedFile).toHaveBeenCalledWith("notes.txt");
      // Counted from the pick, not from the input after it's cleared.
      expect(onEvent).toHaveBeenCalledWith({ name: "chai_composer_media_attached", properties: { count: 2, unsupported_count: 1 } });
      // An image shows as a thumbnail; other kinds show their icon.
      expect(document.querySelectorAll(".chai-composer__thumb-img")).toHaveLength(1);
      expect(document.querySelectorAll(".chai-composer__thumb-icon")).toHaveLength(1);
    });

    it("removes an attachment from its thumbnail", async () => {
      const onAttachmentsChange = vi.fn();
      const attachments: ComposerAttachment[] = [
        { id: "a", src: "data:audio/mpeg;base64,AA", kind: "audio", name: "a.mp3" },
        { id: "v", src: "data:video/mp4;base64,AA", kind: "video", name: "v.mp4" },
      ];
      const screen = harness({ attachments, onAttachmentsChange });
      await screen.getByRole("button", { name: "Remove attachment" }).first().click();
      expect(onAttachmentsChange).toHaveBeenCalledWith([attachments[1]]);
    });

    it("shows no add or remove controls when there's nowhere to put files", async () => {
      const attachments: ComposerAttachment[] = [{ id: "a", src: "data:image/png;base64,x", kind: "image", name: "a.png" }];
      const screen = harness({ attachments, onAttachMenuSelect: () => {} });
      await expect.element(screen.getByRole("button", { name: "Remove attachment" })).not.toBeInTheDocument();
      await screen.getByRole("button", { name: "Add media" }).click();
      await expect.element(screen.getByRole("menuitem", { name: "Add media" })).not.toBeInTheDocument();
      await expect.element(screen.getByRole("menuitem", { name: "Create image" })).toBeVisible();
    });
  });

  describe("Composer model and option menus", () => {
    it("turns auto-select off when the use case changes, so the new one's model is picked by hand", async () => {
      const onAutoSelectModelChange = vi.fn();
      const screen = controlled<ComposerProps>(
        render,
        {
          value: "a mug",
          onChange: () => {},
          onSubmit: () => {},
          useCase: IMAGE,
          onClearUseCase: () => {},
          modelId: null,
          onModelChange: () => {},
          showAutoSelectToggle: true,
          autoSelectModel: true,
          onAutoSelectModelChange,
        },
        { onChange: "value", onModelChange: "modelId", onAutoSelectModelChange: "autoSelectModel" }
      );
      await expect.element(screen.getByText("Auto-select")).toBeVisible();

      // Remove Create image, then pick Create video.
      await screen.rerender({ useCase: null });
      await screen.rerender({ useCase: VIDEO });
      await expect.poll(() => onAutoSelectModelChange.mock.calls).toEqual([[false]]);
      // Video's own Model menu: nothing picked yet, and the switch off.
      await screen.getByText("Select model").click();
      await expect.element(screen.getByRole("switch", { name: "Auto-select model" })).not.toBeChecked();
    });

    it("keeps a builder's auto-select when there's no switch for the end user", async () => {
      const onAutoSelectModelChange = vi.fn();
      const screen = harness({ useCase: IMAGE, autoSelectModel: true, onAutoSelectModelChange });
      await screen.rerender({ useCase: VIDEO });
      await expect.element(screen.getByText("Auto-select")).toBeVisible();
      expect(onAutoSelectModelChange).not.toHaveBeenCalled();
    });

    it("multi-select models adds and removes picks", async () => {
      const onModelIdsChange = vi.fn();
      const screen = harness({ useCase: IMAGE, models: MODELS, multiSelectModels: true, modelIds: ["fal/fast"], onModelIdsChange });
      await screen.getByText("Fast Image").click();
      await screen.getByRole("button", { name: "Pro Image" }).click();
      expect(onModelIdsChange).toHaveBeenLastCalledWith(["fal/fast", "fal/pro"]);
      // The option, not the trigger (which also reads "Fast Image").
      await screen.getByRole("button", { name: "Fast Image", pressed: true }).click();
      expect(onModelIdsChange).toHaveBeenLastCalledWith([]);
    });

    it("names the trigger by how many models are picked", async () => {
      const screen = harness({ useCase: IMAGE, models: MODELS, multiSelectModels: true, modelIds: ["fal/fast", "fal/pro"] });
      await expect.element(screen.getByText("2 models")).toBeVisible();
    });

    it("turning auto-select on clears multi-select picks", async () => {
      const onModelIdsChange = vi.fn();
      const screen = harness({ useCase: IMAGE, models: MODELS, multiSelectModels: true, modelIds: ["fal/fast"], autoSelectModel: false, onModelIdsChange });
      await screen.rerender({ autoSelectModel: true });
      await expect.poll(() => onModelIdsChange.mock.calls).toEqual([[[]]]);
    });

    it("multi-use-case select: a Model menu per use case, a pick each before submit, and each chip removes its use case", async () => {
      const onUseCasesChange = vi.fn();
      const onSubmit = vi.fn();
      const useCases: ComposerUseCase[] = [IMAGE, VIDEO];
      const videoModels: ModelOption[] = [{ id: "fal/video", label: "Clip Pro", provider: "fal", speed: "slow" }];
      const screen = controlled<ComposerProps>(
        render,
        {
          value: "a mug",
          onChange: () => {},
          multiSelectUseCases: true,
          useCases,
          onUseCasesChange,
          modelsByKind: { image: MODELS, video: videoModels },
          modelIds: [],
          onModelIdsChange: () => {},
          onSubmit,
        },
        { onModelIdsChange: "modelIds" }
      );
      await screen.getByText("Image model").click();
      await screen.getByRole("button", { name: "Pro Image" }).click();
      // Video has no model yet: no submit on an engine default.
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).not.toHaveBeenCalled();
      await screen.getByText("Video model").click();
      await screen.getByRole("button", { name: "Clip Pro" }).click();
      await expect.element(screen.getByText("Pro Image")).toBeVisible();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit.mock.calls[0]![0].selections).toEqual([
        { useCase: IMAGE, modelIds: ["fal/pro"], models: MODELS },
        { useCase: VIDEO, modelIds: ["fal/video"], models: videoModels },
      ]);

      await screen.getByText("Video", { exact: true }).hover();
      await screen.getByRole("button", { name: "Remove Video" }).click();
      expect(onUseCasesChange).toHaveBeenCalledWith([IMAGE]);
    });

    it("multi-use-case select: no auto-select switch, even when the builder offers one", async () => {
      const screen = harness({
        multiSelectUseCases: true,
        useCases: [IMAGE, VIDEO],
        modelsByKind: { image: MODELS, video: [{ id: "fal/video", label: "Clip Pro", provider: "fal", speed: "slow" }] },
        showAutoSelectToggle: true,
        autoSelectModel: true,
      });
      await screen.getByText("Image model").click();
      await expect.element(screen.getByRole("switch", { name: "Auto-select model" })).not.toBeInTheDocument();
      await expect.element(screen.getByRole("button", { name: "Pro Image" })).toBeEnabled();
    });

    it("offers the picked model's aspect ratios, and shows the one picked", async () => {
      const onAspectRatioChange = vi.fn();
      const screen = harness({ useCase: IMAGE, models: [SQUARE_WIDE, WIDE_TALL], modelId: "fal/sw", onAspectRatioChange });
      await screen.getByText("Aspect ratio").click();
      await expect.element(screen.getByRole("button", { name: "1:1" })).toBeInTheDocument();
      await expect.element(screen.getByRole("button", { name: "9:16" })).not.toBeInTheDocument();
      await screen.getByRole("button", { name: "16:9" }).click();
      expect(onAspectRatioChange).toHaveBeenCalledWith("16:9");
      await screen.rerender({ aspectRatio: "16:9" });
      await expect.element(screen.getByRole("button", { name: "16:9", expanded: false })).toBeVisible();
    });

    it("with no model picked, offers only ratios every model takes, with the builder's labels", async () => {
      const screen = harness({
        useCase: IMAGE,
        models: [SQUARE_WIDE, WIDE_TALL],
        aspectRatios: [
          { value: "1:1", label: "Square" },
          { value: "16:9", label: "Wide" },
        ],
      });
      await screen.getByText("Aspect ratio").click();
      await expect.element(screen.getByRole("button", { name: "Wide" })).toBeInTheDocument();
      await expect.element(screen.getByRole("button", { name: "Square" })).not.toBeInTheDocument();
    });

    it("hides the menu for a model that sets its own shape", async () => {
      const screen = harness({ useCase: IMAGE, models: [OWN_SHAPE], modelId: "fal/own", aspectRatios: [{ value: "1:1", label: "1:1" }] });
      await expect.element(screen.getByText("Own shape")).toBeInTheDocument();
      await expect.element(screen.getByText("Aspect ratio")).not.toBeInTheDocument();
    });

    it("offers Chai's suggested models when the app passes none, and picks none: submit waits for a pick", async () => {
      const onSubmit = vi.fn();
      const screen = harness({ value: "a mug", useCase: IMAGE, onModelChange: () => {}, onSubmit }, { holdModel: true });
      await expect.element(screen.getByText("Select model")).toBeVisible();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).not.toHaveBeenCalled();

      const first = suggestedModels("text-to-image")[0]!;
      await screen.getByText("Select model").click();
      await screen.getByRole("button", { name: first.label }).click();
      await expect.element(screen.getByText(first.label)).toBeVisible();
      // The suggested list's ratios fill the menu.
      await expect.element(screen.getByText("Aspect ratio")).toBeInTheDocument();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit.mock.calls[0]![0]).toMatchObject({ modelId: first.id });
      expect(onSubmit.mock.calls[0]![0].selections[0].models.length).toBeGreaterThan(1);
    });


    it("suggests edit models in edit mode, and none for a text request", async () => {
      const edit = harness({ useCase: EDIT_IMAGE_USE_CASE });
      await edit.getByText("Select model").click();
      await expect.element(edit.getByRole("button", { name: suggestedModels("image-edit")[0]!.label })).toBeInTheDocument();
      edit.unmount();
      const text = harness();
      await expect.element(text.getByText("Select model")).not.toBeInTheDocument();
    });


    it("hides the Model and Aspect ratio menus with nowhere for a pick to go, and still runs the first suggested model", async () => {
      const onSubmit = vi.fn();
      const screen = render({ value: "a mug", onChange: () => {}, useCase: IMAGE, onSubmit });
      await expect.element(screen.getByText("Select model")).not.toBeInTheDocument();
      await expect.element(screen.getByText(suggestedModels("text-to-image")[0]!.label)).not.toBeInTheDocument();
      await expect.element(screen.getByText("Aspect ratio")).not.toBeInTheDocument();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit.mock.calls[0]![0]).toMatchObject({ modelId: suggestedModels("text-to-image")[0]!.id });
    });

    it("shows a pick that isn't in the current list as unpicked, and won't submit it", async () => {
      const onSubmit = vi.fn();
      const screen = harness({ value: "a mug", useCase: IMAGE, models: MODELS, modelId: "gone/model", onSubmit });
      await expect.element(screen.getByText("Select model")).toBeInTheDocument();
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit).not.toHaveBeenCalled();
    });


    it("never submits a ratio the picked model doesn't take", async () => {
      const onSubmit = vi.fn();
      const screen = harness({ value: "a mug", useCase: IMAGE, models: [SQUARE_WIDE], modelId: "fal/sw", aspectRatio: "9:16", onSubmit });
      await screen.getByRole("button", { name: "Submit" }).click();
      expect(onSubmit.mock.calls[0]![0]).toMatchObject({ aspectRatio: null });
    });
  });

  describe("Composer accessibility", () => {
    /** The Composer's busiest everyday state: a use case, a model menu with the auto-select switch, aspect ratios, Enhance. */
    const full = () =>
      controlled<ComposerProps>(
        render,
        {
          value: "a mug",
          onChange: () => {},
          onSubmit: () => {},
          onEnhance: () => {},
          useCase: IMAGE,
          onClearUseCase: () => {},
          models: MODELS,
          modelId: "fal/fast",
          onModelChange: () => {},
          showAutoSelectToggle: true,
          onAutoSelectModelChange: () => {},
          aspectRatios: [
            { value: "1:1", label: "1:1" },
            { value: "16:9", label: "16:9" },
          ],
          aspectRatio: "1:1",
          onAspectRatioChange: () => {},
        },
        { onChange: "value", onModelChange: "modelId" }
      );

    it("passes axe, with the model menu closed and open, and names the auto-select switch", async () => {
      const screen = full();
      expect(await wcagViolations()).toEqual([]);
      await screen.getByText("Fast Image").click();
      expect(await wcagViolations()).toEqual([]);
      await expect.element(screen.getByRole("switch", { name: "Auto-select model" })).toBeInTheDocument();
    });

    it("passes axe editing an image, with region chips", async () => {
      render({
        value: "",
        onChange: () => {},
        onSubmit: () => {},
        useCase: EDIT_IMAGE_USE_CASE,
        onClearUseCase: () => {},
        attachments: [{ id: "a", src: svg, kind: "image" }],
        regions: [{ id: "r1", number: 1, box: { x: 0, y: 0, width: 0.5, height: 0.5 }, prompt: "x" }],
        onRegionsChange: () => {},
      });
      expect(await wcagViolations()).toEqual([]);
    });

    // axe accepts a placeholder as a field's name, so this is checked directly.
    it("names the prompt field, defaulting to the placeholder", async () => {
      const screen = render({ value: "", onChange: () => {}, onSubmit: () => {}, placeholder: "Describe media to create" });
      await expect.element(screen.getByRole("textbox", { name: "Describe media to create" })).toBeInTheDocument();
      await screen.rerender({ value: "", onChange: () => {}, onSubmit: () => {}, promptLabel: "Prompt" });
      await expect.element(screen.getByRole("textbox", { name: "Prompt" })).toBeInTheDocument();
    });

    it("puts your own + menu items above the built-in ones", async () => {
      const onSelect = vi.fn();
      const screen = harness({ extraMenuItems: [{ id: "page", label: "Use this page", onSelect }] }, { holdAttachments: true });
      await screen.getByRole("button", { name: "Add" }).click();
      const items = [...document.querySelectorAll(".chai-composer__attach-menu-item")].map((el) => el.textContent?.trim());
      expect(items).toEqual(["Use this page", "Add media"]);
      await screen.getByRole("menuitem", { name: "Use this page" }).click();
      expect(onSelect).toHaveBeenCalledOnce();
      expect(document.querySelector(".chai-composer__attach-menu")).toBeNull();
    });

    it("shows the + button for your own items alone", async () => {
      const screen = harness({ extraMenuItems: [{ id: "page", label: "Use this page", onSelect: () => {} }] });
      await screen.getByRole("button", { name: "Add" }).click();
      await expect.element(screen.getByRole("menuitem", { name: "Use this page" })).toBeInTheDocument();
    });

    it("shows context chips, removable when they have onRemove", async () => {
      const onRemove = vi.fn();
      const screen = harness({
        contextChips: [
          { id: "page", label: "This page", onRemove },
          { id: "fixed", label: "Pinned" },
        ],
      });
      const chips = [...document.querySelectorAll(".chai-composer__chip--context")].map((el) => el.textContent?.trim());
      expect(chips).toEqual(["This page", "Pinned"]);
      await screen.getByRole("button", { name: "Remove This page" }).click();
      expect(onRemove).toHaveBeenCalledOnce();
      expect(document.querySelector('[aria-label="Remove Pinned"]')).toBeNull();
    });

    it("grows to fit a long placeholder while empty", async () => {
      const screen = harness({ placeholder: "Ask" });
      screen.container.style.width = "240px";
      const field = () => screen.getByRole("textbox").element() as HTMLTextAreaElement;
      await screen.rerender({ placeholder: "Ask" });
      const oneLine = field().offsetHeight;
      await screen.rerender({ placeholder: "Ask about this page, or ask something else entirely" });
      await expect.poll(() => field().offsetHeight).toBeGreaterThan(oneLine);
    });
  });
  describe("Composer with the shadcn adapter", () => {
    // A host app's shadcn variables: light on the page, dark under `.dark`.
    const HOST = `
      :root { --background: rgb(255, 255, 255); --foreground: rgb(10, 10, 10); --card: rgb(250, 240, 230);
        --primary: rgb(30, 60, 200); --primary-foreground: rgb(255, 255, 255); --border: rgb(220, 220, 220);
        --input: rgb(1, 2, 3); --muted-foreground: rgb(100, 100, 100); --radius: 4px; }
      .dark { --background: rgb(0, 0, 0); --card: rgb(20, 20, 20); --primary: rgb(200, 30, 60); --input: rgb(90, 90, 90); }`;
    let styles: HTMLStyleElement[] = [];
    const addStyle = (css: string) => {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
      styles.push(style);
    };
    afterEach(() => {
      styles.forEach((s) => s.remove());
      styles = [];
      document.documentElement.classList.remove("dark");
      document.documentElement.removeAttribute("data-chai-theme");
    });
    const bar = () => document.querySelector<HTMLElement>(".chai-composer")!;

    it("takes the host's colors and corners", async () => {
      addStyle(HOST);
      addStyle(shadcnTheme);
      harness();
      const style = getComputedStyle(bar());
      expect(style.backgroundColor).toBe("rgb(250, 240, 230)");
      expect(style.borderTopColor).toBe("rgb(1, 2, 3)");
      // Chai's 22px bar at shadcn's 10px default is 2.2 times the host's radius.
      expect(style.borderTopLeftRadius).toBe("8.8px");
      expect(style.getPropertyValue("--md-sys-color-primary").trim()).toBe("rgb(30, 60, 200)");
    });

    it("follows the host's .dark, on the page or on one section", async () => {
      addStyle(HOST);
      addStyle(shadcnTheme);
      const screen = harness();
      document.documentElement.classList.add("dark");
      expect(getComputedStyle(bar()).backgroundColor).toBe("rgb(20, 20, 20)");
      document.documentElement.classList.remove("dark");
      screen.container.classList.add("dark");
      const style = getComputedStyle(bar());
      expect(style.backgroundColor).toBe("rgb(20, 20, 20)");
      // Material's colors are declared again there, or they'd keep the page's light values.
      expect(style.getPropertyValue("--md-sys-color-primary").trim()).toBe("rgb(200, 30, 60)");
      screen.container.classList.remove("dark");
    });

    it("lets the host own light and dark over data-chai-theme, whatever the import order", async () => {
      addStyle(shadcnTheme);
      addStyle(HOST);
      harness();
      document.documentElement.setAttribute("data-chai-theme", "dark");
      expect(getComputedStyle(bar()).backgroundColor).toBe("rgb(250, 240, 230)");
    });
  });
}
