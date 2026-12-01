/**
 * The Composer's behavior with no framework: turns a submit payload into
 * `Request` → `Run` → `Result` (§6), fanning out across `engine.generate`
 * calls and folding each one back into state as it settles. A small store
 * (`getState` + `subscribe`) that `useComposer` (React) and the Vue
 * composable wrap; the pure transitions live in `run.ts`.
 */
import {
  abortError,
  createMockEngine,
  isAbortError,
  mockEngine,
  normalizeGenerationError,
  type GenerationEngine,
} from "./engine.js";
import { routeModel, type ModelRoutingInput, type ModelRoutingResult } from "./model-routing.js";
import { buildRegionEditPrompt, PRECISE_EDIT_MODELS, type EditRegion } from "./region-edit.js";
import { pickReasoning, reasoningModelFor, type Reasoning } from "./reasoning.js";
import {
  addEvaluations,
  cancelResult,
  createRun,
  deriveGenerationUseCase,
  failResult,
  resolveResult,
  ROUTING_MODEL_ID,
  startResult,
  streamResult,
  type Request,
  type ResultStatus,
  type Run,
} from "./run.js";
import type { ComposerPromptField } from "./composer-view.js";
import { fitImagesToRatio, type StartImageFit } from "./image-fit.js";
import {
  buildJudgePrompt,
  DEFAULT_EVALUATION_CHECKS,
  parseJudgeReply,
  type EvaluationCheck,
  type JudgePromptInput,
} from "./evaluation-judge.js";
import type { AudioUseCase, DroppedMedia, GenerationUseCase, MediaKind, ModelOption, OutputKind, ParameterOption } from "./types.js";

export interface ComposerAttachment extends DroppedMedia {
  id: string;
}

/**
 * The selected generation use case, shown as a removable chip (reference:
 * the mock's "Video"/"Image" chip) — deliberately independent of
 * `attachments`: a use case can be picked from the attach menu with nothing
 * attached yet (e.g. "Create video"). Composer never derives this from
 * `attachments` itself (that's app-level policy, not a Composer opinion —
 * the design). With none picked, `defaultUseCase` applies.
 */
export interface ComposerUseCase {
  kind: OutputKind;
  label: string;
  /**
   * An edit of the attached image rather than a new one: no aspect ratio,
   * region chips when `regions` is set, and a submit needs only an image and
   * either a prompt or a region. Images only for now.
   */
  edit?: boolean;
  /** For an `"audio"` use case, which audio it creates: spoken words or music. */
  audio?: AudioUseCase;
  /** A `"text"` use case that asks for code: a Language menu, and the picked language written into the prompt. */
  code?: boolean;
}

/** A plain text request — what a submit means when no use case is picked, unless the builder sets `defaultUseCase`. */
export const TEXT_USE_CASE: ComposerUseCase = { kind: "text", label: "Text" };

/** Editing the attached image, the attach menu's "Edit image". Pair it with `useComposer`'s `editImage` and an `EditCard`. */
export const EDIT_IMAGE_USE_CASE: ComposerUseCase = { kind: "image", label: "Edit image", edit: true };

/** Spoken audio from text, the attach menu's "Create speech". */
export const CREATE_SPEECH_USE_CASE: ComposerUseCase = { kind: "audio", label: "Speech", audio: "speech" };

/** Music from a description, the attach menu's "Create music". */
export const CREATE_MUSIC_USE_CASE: ComposerUseCase = { kind: "audio", label: "Music", audio: "music" };

/** Code from a description, the attach menu's "Create code". It returns text, so it runs on the text engine (the reasoning engine by default). */
export const CREATE_CODE_USE_CASE: ComposerUseCase = { kind: "text", label: "Code", code: true };

/**
 * Create code's Language menu when the builder passes no `codeLanguages`.
 * Not tied to a model: any code model writes any of these. With none
 * picked (Auto), the prompt asks the model to use the language the request
 * names, or the one that suits the task best.
 */
export const DEFAULT_CODE_LANGUAGES: ParameterOption<string>[] = [
  { value: "typescript", label: "TypeScript" },
  { value: "javascript", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "html-css", label: "HTML and CSS" },
  { value: "sql", label: "SQL" },
  { value: "java", label: "Java" },
  { value: "kotlin", label: "Kotlin" },
  { value: "swift", label: "Swift" },
  { value: "csharp", label: "C#" },
  { value: "cpp", label: "C++" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "php", label: "PHP" },
  { value: "ruby", label: "Ruby" },
  { value: "bash", label: "Bash" },
];

/** One use case to run and the models picked for it. Empty `modelIds` means the engine's default model. */
export interface ComposerSelection {
  useCase: ComposerUseCase;
  modelIds: string[];
  /** The models offered for this use case: what auto-select routes among. */
  models: ModelOption[];
}

/**
 * Everything Composer itself tracks, assembled into one object at submit
 * time — an honest snapshot of the component's own state, handed to
 * `onSubmit` so a builder doesn't have to re-derive it from five
 * separately-controlled props they already hold.
 */
export interface ComposerSubmitPayload {
  value: string;
  attachments: ComposerAttachment[];
  /** The use case to run — the picked one, or `defaultUseCase` when none is picked. The first one with `multiSelectUseCases`. */
  useCase: ComposerUseCase;
  /** The first picked model, or null for the engine's default. */
  modelId: string | null;
  aspectRatio: string | null;
  /** Everything to run: one entry per use case with its picked models. A single entry unless `multiSelectUseCases` is on. */
  selections: ComposerSelection[];
  /** When true, the model is chosen at submit (`useComposer` routes among each selection's `models`), not by the picks. */
  autoSelectModel: boolean;
  /** An edit's marked regions, each with its own instruction. Empty unless the use case is an edit. */
  regions?: EditRegion[];
  /** A world's character, the person's own figure in it. With a world use case, `value` is the environment. Undefined for other use cases. */
  character?: string;
  /** The picked frame rate for a world, or null for the model's default. Undefined for other use cases. */
  frameRate?: number | null;
  /** The picked voice for Create speech, or null for the model's default. Undefined for other use cases. */
  speechVoice?: string | null;
  /** The picked genres for Create music, written into the prompt at submit. Undefined for other use cases. */
  genres?: string[];
  /** The picked language's label for Create code, written into the prompt at submit; null is Auto (the prompt tells the model to choose). Undefined for other use cases. */
  codeLanguage?: string | null;
}

/** A music prompt with the picked genres written in: music models take genre as part of the description. */
export function promptWithGenres(prompt: string, genres: string[]): string {
  return genres.length > 0 ? `${prompt.trim()}\n\nGenre: ${genres.join(", ")}` : prompt;
}

/**
 * What Create code adds to the prompt with the Language menu on Auto: a
 * language named in the request wins, and with none named the model picks
 * the one that suits the task best.
 */
export const AUTO_CODE_LANGUAGE_INSTRUCTION =
  "Language: use the language or framework this request names. If it names none, choose the most appropriate language for the task.";

/** A code prompt with the picked language written in, or with none picked (Auto), the instruction to choose one. */
export function promptWithCodeLanguage(prompt: string, language: string | null | undefined): string {
  return `${prompt.trim()}\n\n${language ? `Language: ${language}` : AUTO_CODE_LANGUAGE_INSTRUCTION}`;
}

/**
 * The inputs one engine call takes from a submit, for one selection: the
 * prompt as the model reads it (music's genres or code's language written
 * in) and the model, aspect ratio and voice when set. The store builds its
 * requests from this, and a builder can show it, so what's displayed is
 * what's sent.
 */
export function engineCallInputs(payload: ComposerSubmitPayload, selection: ComposerSelection) {
  const audio = selection.useCase.audio;
  return {
    modelId: selection.modelIds[0] ?? null,
    prompt:
      audio === "music"
        ? promptWithGenres(payload.value, payload.genres ?? [])
        : selection.useCase.code
          ? promptWithCodeLanguage(payload.value, payload.codeLanguage)
          : payload.value,
    aspectRatio: payload.aspectRatio ?? null,
    ...(audio === "speech" && payload.speechVoice ? { voice: payload.speechVoice } : {}),
  };
}

/**
 * One version of the image being edited: the original, or the result of an
 * edit. The composer's `edit.versions` builds these from its runs.
 */
export interface EditVersion {
  id: string;
  /** The image, once there is one. */
  src?: string;
  /** The image this version was edited from, shown under the progress spinner until `src` arrives. */
  from?: string;
  status: ResultStatus;
  /** The regions this version was made with (none for the original). Shown faintly, for reference. */
  regions: EditRegion[];
  error?: string;
}

/** A result's `modelId` when nothing was picked: the engine runs its own default model. */
export const DEFAULT_MODEL_ID = "default";

export interface ComposerOptions {
  /** The generation engine a submitted run actually calls. Defaults to `mockEngine`. */
  engine?: GenerationEngine;
  /**
   * Engines per use-case kind, overriding `engine` for that kind — needed
   * for multi-use-case select, since one Fal engine outputs one kind, e.g.
   * `{ image: createFalEngine({ outputKind: "image" }), video: createFalEngine({ outputKind: "video" }) }`.
   */
  engineByKind?: Partial<Record<OutputKind, GenerationEngine>>;
  /**
   * The engine for text requests (a Composer with no use case picked, or a
   * text use case). Defaults to `reasoningEngine`, and to a mock text engine
   * when neither is set, so a text prompt always gets a reply.
   */
  textEngine?: GenerationEngine;
  /** The model text requests use when none is picked. Defaults to the reasoning model for the attachments' kinds, then the text engine's own default. */
  textModel?: string;
  /**
   * The reasoning engine Enhance calls — deliberately separate from
   * `engine`: Fal's own text/vision access is itself an
   * OpenRouter proxy, so defaulting Enhance to a Fal `engine` would
   * silently double-proxy. Must return text. Set together with
   * `reasoningModel` to override the nearest `ChaiProvider`'s pair; with
   * neither set here nor a provider, `enhance` stays `undefined`, same
   * shape as `Composer`'s own "omit `onEnhance` to hide the button" convention.
   */
  reasoningEngine?: GenerationEngine;
  /** Set with `reasoningEngine` to override the provider's pair; used for every kind (§5.5). */
  reasoningModel?: string;
  /**
   * Overrides the instruction wrapping a raw prompt for Enhance. Defaults to
   * `buildEnhancePrompt`, a rewrite instruction for the kind of prompt:
   * still, video, text, or a world's environment or character (`field`).
   */
  enhancePrompt?: (value: string, mode?: GenerationUseCase, field?: ComposerPromptField) => string;
  /**
   * Auto-select: with `autoSelectModel` on in the payload, the reasoning
   * model picks one model per use case at submit, then these fire with the
   * pick so the Composer's trigger shows it. Wire them to the same state as
   * Composer's `onModelChange` / `onModelIdsChange`.
   */
  onModelChange?: (modelId: string) => void;
  onModelIdsChange?: (modelIds: string[]) => void;
  /** Replaces the routing instruction (`buildModelRoutingPrompt`). */
  routingPrompt?: (input: ModelRoutingInput) => string;
  /**
   * Fires when auto-select couldn't route and fell back to the first listed
   * model: no reasoning model, a failed reasoning call (e.g. a bad key), or
   * a reply naming no listed model. The request still runs.
   */
  onRoutingFallback?: (result: Extract<ModelRoutingResult, { status: "fallback" }>) => void;
  /**
   * The image to edit, when the Composer's use case is an edit (e.g.
   * `EDIT_IMAGE_USE_CASE`) and an image is attached. While it's set, `edit`
   * returns props for an `EditCard`, and each edit's results become new
   * versions of the image. Changing it to another image starts over.
   */
  editImage?: DroppedMedia | null;
  /**
   * How a video's attached start image meets the picked aspect ratio:
   * `"crop"` (the default) cuts it around its center, `"pad"` adds black
   * bars. The ratio always wins, so the video comes out in it even on
   * image-to-video models that otherwise take the image's shape.
   */
  startImageFit?: StartImageFit;
  /**
   * Opt-in, off by default: the model that checks each text or image
   * result against `judgeChecks`, run on the reasoning engine (a
   * `ChaiProvider`, or `reasoningEngine`). Each check becomes a pass or
   * fail tag in the result's `evaluations`, after any your backend added.
   * There's no default model: you name it. Video results aren't judged.
   */
  judgeModel?: string;
  /** What the judge checks, in your words. Defaults to `DEFAULT_EVALUATION_CHECKS`, one "Matches prompt" check. */
  judgeChecks?: EvaluationCheck[];
  /** Replaces the judge's prompt. Defaults to `buildJudgePrompt`; call it to add to the default rather than rewrite it. */
  judgePrompt?: (input: JudgePromptInput) => string;
  /** Replaces how an edit's prompt and regions become the model's prompt. Defaults to `buildRegionEditPrompt`, in the model's `regionFormat`. */
  editPrompt?: (args: { prompt: string; regions: EditRegion[]; model?: ModelOption }) => string;
  onRun?: (run: Run) => void;
  onResult?: (run: Run, resultId: string) => void;
  onError?: (run: Run, resultId: string) => void;
}

export interface ComposerState {
  /** One run per use case submitted: a single run unless the Composer has `multiSelectUseCases` on. */
  runs: Run[];
  enhancing: boolean;
  routing: boolean;
  /** Edit mode. Each edit's runs are kept (not replaced by the next submit), since every result is a version of the image the person can page back to. */
  editRuns: Run[];
  regions: EditRegion[];
  activeVersion: number;
  /** The image the edit state belongs to. Another image starts over. */
  editSource: string | null;
  /** Numbers each image, so its original version has its own id and EditCard starts it clean. */
  editImageCount: number;
}

/** Props for an `EditCard` (spread them in), and `regions` for `Composer`. */
export interface ComposerEdit {
  versions: EditVersion[];
  activeVersion: number;
  onActiveVersionChange: (index: number) => void;
  regions: EditRegion[];
  onRegionsChange: (regions: EditRegion[]) => void;
}

const mockTextEngine = createMockEngine({ outputKind: "text" });

/**
 * Enhance's default instruction: wraps the person's text in a rewrite
 * request for the kind of prompt (still, video, text, speech, music, or a
 * world's environment or character). Exported so an `enhancePrompt` can
 * build on it instead of starting over.
 */
export function buildEnhancePrompt(value: string, mode?: GenerationUseCase, field: ComposerPromptField = "prompt"): string {
  const reply = "Reply with only the rewritten description, nothing else.";
  if (field === "environment") {
    return `Rewrite the following description of an interactive world for a world model to be more detailed and specific, keeping the same intent: the setting, its look and lighting, and how the person moves through it. Don't add a character. ${reply}\n\n${value}`;
  }
  if (field === "character") {
    return `Rewrite the following description of the character a person plays in an interactive world to be more detailed and specific, keeping the same intent: who or what they are, how they look, and how they move. Don't describe the world around them. ${reply}\n\n${value}`;
  }
  // The prompt is the script itself: keep the words, only make them read aloud well.
  if (mode === "text-to-speech") {
    return `Edit the following text so it reads naturally when spoken aloud: fix punctuation, and spell out numbers, symbols and abbreviations. Keep the same words and meaning. Reply with only the edited text, nothing else.\n\n${value}`;
  }
  // Keep the language the person named: Chai never picks one for them.
  if (mode === "text-to-code") {
    return `Rewrite the following request for code to be more detailed and specific, keeping the same intent: what the code should do, its inputs and outputs, and any constraints. Keep any language or framework it names, and don't add one. Reply with only the rewritten request, nothing else.\n\n${value}`;
  }
  const subject = mode === "text-to-music"
    ? "a music-generation"
    : mode?.includes("video")
    ? "a video-generation"
    : mode === "text-to-text" || mode === "vision"
      ? "an AI assistant"
      : "an image-generation";
  return `Rewrite the following ${subject} prompt to be more detailed and specific, keeping the same intent. Reply with only the rewritten prompt, nothing else.\n\n${value}`;
}

function defaultEditPrompt({ prompt, regions, model }: { prompt: string; regions: EditRegion[]; model?: ModelOption }): string {
  return buildRegionEditPrompt({ prompt, regions, format: model?.regionFormat });
}

const imageOnly = (media: DroppedMedia | null | undefined) => (media?.kind === "image" ? media : null);

/**
 * `getOptions` is read on every call, so options can change between
 * renders; `getProvided` is the nearest provider's reasoning, if any.
 */
export function createComposerStore(getOptions: () => ComposerOptions, getProvided: () => Reasoning | undefined = () => undefined) {
  let state: ComposerState = {
    runs: [],
    enhancing: false,
    routing: false,
    editRuns: [],
    regions: [],
    activeVersion: 0,
    editSource: imageOnly(getOptions().editImage)?.src ?? null,
    editImageCount: 0,
  };
  const listeners = new Set<() => void>();

  // Edit state belongs to one image: a read sees another image's state as
  // empty, and the first write after the change actually clears it.
  const forImage = (s: ComposerState, image = imageOnly(getOptions().editImage)): ComposerState => {
    const src = image?.src ?? null;
    return src === s.editSource
      ? s
      : { ...s, editSource: src, editImageCount: s.editImageCount + 1, editRuns: [], regions: [], activeVersion: 0 };
  };
  const set = (fn: (s: ComposerState) => Partial<ComposerState>) => {
    const current = forImage(state);
    state = { ...current, ...fn(current) };
    for (const l of listeners) l();
  };

  let versionsCache: { image: DroppedMedia | null; editRuns: Run[]; count: number; versions: EditVersion[] } | null = null;
  const versionsOf = (s: ComposerState, image: DroppedMedia | null): EditVersion[] => {
    if (versionsCache && versionsCache.image === image && versionsCache.editRuns === s.editRuns && versionsCache.count === s.editImageCount) {
      return versionsCache.versions;
    }
    const versions: EditVersion[] = image
      ? [
          { id: `original-${s.editImageCount}`, src: image.src, status: "done", regions: [] },
          ...s.editRuns.flatMap((run) =>
            run.results.map((r) => ({
              id: r.id,
              src: r.output?.src,
              from: run.request.attachments[0]?.src,
              status: r.status,
              regions: (run.request.params.regions as EditRegion[] | undefined) ?? [],
              error: r.error?.message,
            }))
          ),
        ]
      : [];
    versionsCache = { image, editRuns: s.editRuns, count: s.editImageCount, versions };
    return versions;
  };

  const reasoning = () => pickReasoning(getOptions(), getProvided());

  // Each submit gets an id, so routing that settles after a newer submit is dropped.
  let submitId = 0;
  // Aborts the current submit's engine calls: on `cancel()`, and when a newer
  // submit replaces it (its results would be dropped anyway).
  let controller: AbortController | null = null;
  // Edit placeholders from routing waits, dropped from the history when the
  // next real runs start (including ones a newer submit abandoned).
  let placeholderIds = new Set<string>();

  // One request per selection. An edit runs on the image version showing
  // in the EditCard (the original until an edit lands) and carries its regions.
  function buildRequest(payload: ComposerSubmitPayload, selection: ComposerSelection) {
    const opts = getOptions();
    const r = reasoning();
    const isText = selection.useCase.kind === "text";
    const isEdit = Boolean(selection.useCase.edit && opts.editImage?.kind === "image");
    const image = imageOnly(opts.editImage);
    const s = forImage(state, image);
    const shown = versionsOf(s, image)[s.activeVersion];
    const editFrom = shown?.status === "done" && shown.src ? shown.src : opts.editImage?.src;
    const attachments: DroppedMedia[] = isEdit && editFrom ? [{ src: editFrom, kind: "image" }] : payload.attachments;
    // Nothing picked: text uses the builder's text model when there is
    // one; otherwise the engine runs its own default. Never a silent no-op.
    const fallback = isText ? (opts.textModel ?? (r && reasoningModelFor(r, attachments))) : undefined;
    const params: Record<string, unknown> = payload.aspectRatio && !isEdit ? { aspectRatio: payload.aspectRatio } : {};
    if (isEdit) params.regions = payload.regions ?? [];
    // A world's extra inputs, for a world engine to map to its model.
    if (selection.useCase.kind === "world") {
      if (payload.character?.trim()) params.character = payload.character;
      if (payload.frameRate != null) params.frameRate = payload.frameRate;
    }
    const call = engineCallInputs(payload, selection);
    if (call.voice) params.voice = call.voice;
    const request: Request = {
      mode: deriveGenerationUseCase(selection.useCase, attachments),
      prompt: call.prompt,
      attachments,
      modelIds: selection.modelIds.length > 0 ? selection.modelIds : [fallback ?? DEFAULT_MODEL_ID],
      params,
    };
    const engine = isText
      ? (opts.textEngine ?? r?.engine ?? mockTextEngine)
      : (opts.engineByKind?.[selection.useCase.kind] ?? opts.engine ?? mockEngine);
    return { request, engine, isEdit };
  }

  function start(payload: ComposerSubmitPayload, signal: AbortSignal) {
    const opts = getOptions();
    const newRuns = payload.selections.map((selection) => {
      const { request, engine, isEdit } = buildRequest(payload, selection);
      return { run: createRun(request), engine, isEdit, models: selection.models ?? [] };
    });

    const placeholders = placeholderIds;
    placeholderIds = new Set();
    set((s) => {
      const newEditRuns = newRuns.filter((r) => r.isEdit).map((r) => r.run);
      const kept = s.editRuns.filter((r) => !placeholders.has(r.id));
      const runs = newRuns.map((r) => r.run);
      // Show the first new version, and start the next edit with no regions:
      // these ones now belong to the versions they made.
      if (newEditRuns.length > 0) {
        return {
          runs,
          editRuns: [...kept, ...newEditRuns],
          activeVersion: 1 + kept.reduce((n, r) => n + r.results.length, 0),
          regions: [],
        };
      }
      return placeholders.size > 0 ? { runs, editRuns: kept } : { runs };
    });

    // Results settle independently and out of order — each update only
    // ever touches its own run, and only if that run is still current. A
    // run from an earlier submit is no longer in state (and its calls were
    // aborted), so a late result can't clobber the newer ones.
    const update = (runId: string, fn: (run: Run) => Run) => {
      const apply = (prev: Run[]) => (prev.some((r) => r.id === runId) ? prev.map((r) => (r.id === runId ? fn(r) : r)) : prev);
      set((s) => ({ runs: apply(s.runs), editRuns: apply(s.editRuns) }));
    };

    for (const { run: newRun, engine, isEdit, models } of newRuns) {
      opts.onRun?.(newRun);
      // A video's start image is fitted to the picked ratio first, so the
      // ratio wins on models that otherwise take the image's shape.
      const ratio = newRun.request.params.aspectRatio as string | undefined;
      const fitting =
        ratio && newRun.request.mode === "image-to-video"
          ? fitImagesToRatio(newRun.request.attachments, ratio, opts.startImageFit ?? "crop")
          : null;
      for (const result of newRun.results) {
        update(newRun.id, (r) => startResult(r, result.id));
        // An edit's prompt depends on the model: one with box support gets
        // boxes, any other gets the regions described in words.
        const regions = (newRun.request.params.regions as EditRegion[] | undefined) ?? [];
        const model =
          models.find((m) => m.id === result.modelId) ?? PRECISE_EDIT_MODELS.find((m) => m.id === result.modelId);
        const prompt = isEdit
          ? (opts.editPrompt ?? defaultEditPrompt)({ prompt: newRun.request.prompt, regions, model })
          : newRun.request.prompt;
        const generate = (attachments: DroppedMedia[]) =>
          engine.generate({
            modelId: result.modelId === DEFAULT_MODEL_ID ? undefined : result.modelId,
            prompt,
            attachments,
            aspectRatio: ratio,
            character: newRun.request.params.character as string | undefined,
            frameRate: newRun.request.params.frameRate as number | undefined,
            voice: newRun.request.params.voice as string | undefined,
            // Text engines that stream fill `output` in while still "running".
            onText: (text) => update(newRun.id, (r) => streamResult(r, result.id, text)),
            signal,
          });
        // Straight to the engine unless a start image is being fitted.
        void (
          fitting
            ? fitting.then((fitted) => {
                if (signal.aborted) throw abortError();
                return generate(fitted);
              })
            : generate(newRun.request.attachments)
        ).then(
          ({ src, kind, usage, evaluations }) => {
            update(newRun.id, (r) => resolveResult(r, result.id, { src, kind }, usage, evaluations));
            getOptions().onResult?.(newRun, result.id);
            void judge(newRun, result.id, { src, kind }, signal);
          },
          (err) => {
            if (isAbortError(err)) return update(newRun.id, (r) => cancelResult(r, result.id));
            update(newRun.id, (r) => failResult(r, result.id, normalizeGenerationError(err)));
            getOptions().onError?.(newRun, result.id);
          }
        );
      }
    }
  }

  // The opt-in judge: checks a text or image result against the builder's
  // criteria and adds a tag per check. A reply it can't read adds none.
  async function judge(run: Run, resultId: string, output: { src: string; kind: MediaKind }, signal: AbortSignal) {
    const { judgeModel, judgeChecks = DEFAULT_EVALUATION_CHECKS, judgePrompt = buildJudgePrompt } = getOptions();
    if (!judgeModel || (output.kind !== "text" && output.kind !== "image")) return;
    const checks = judgeChecks.filter((c) => !c.kind || c.kind === output.kind);
    if (checks.length === 0) return;
    const r = reasoning();
    if (!r) return warnOnce("[chai-ui] judgeModel is set, but there's no reasoning engine to run it. Wrap your app in <ChaiProvider> or pass reasoningEngine.");
    const prompt = judgePrompt({
      prompt: run.request.prompt,
      output: output.kind === "image" ? { kind: "image" } : { kind: "text", text: output.src },
      checks,
    });
    try {
      const attachments: DroppedMedia[] = output.kind === "image" ? [{ src: output.src, kind: "image" }] : [];
      const reply = await r.engine.generate({ modelId: judgeModel, prompt, attachments, signal });
      const verdicts = parseJudgeReply(reply.src, checks);
      if (!verdicts) return warnOnce(`[chai-ui] The judge model "${judgeModel}" replied without verdicts Chai can read, so no evaluations were added.`);
      // Only on a run still shown: a newer submit's runs are left alone.
      const add = (runs: Run[]) => runs.map((x) => (x.id === run.id ? addEvaluations(x, resultId, verdicts) : x));
      set((s) => ({ runs: add(s.runs), editRuns: add(s.editRuns) }));
    } catch (err) {
      if (!isAbortError(err)) warnOnce(`[chai-ui] The judge model "${judgeModel}" failed, so no evaluations were added: ${normalizeGenerationError(err).message}`);
    }
  }

  function submit(payload: ComposerSubmitPayload) {
    const id = ++submitId;
    controller?.abort();
    const { signal } = (controller = new AbortController());
    const toRoute = payload.autoSelectModel && payload.selections.some((sel) => sel.models.length > 0);
    if (!toRoute) {
      if (state.routing) set(() => ({ routing: false }));
      start(payload, signal);
      return;
    }

    const opts = getOptions();
    const r = reasoning();
    if (!r) warnNoReasoningOnce("each request runs on the first listed model");
    // Runs exist from the moment of submit, so a result card shows progress
    // while the reasoning model chooses. Their results read "Choosing model".
    const placeholders = payload.selections.map((sel) => {
      const { request, isEdit } = buildRequest(payload, sel);
      const modelIds = sel.models.length > 0 ? [ROUTING_MODEL_ID] : request.modelIds;
      return { run: createRun({ ...request, modelIds }), isEdit };
    });
    set((s) => {
      const next: Partial<ComposerState> = { routing: true, runs: placeholders.map((p) => p.run) };
      const editPlaceholders = placeholders.filter((p) => p.isEdit).map((p) => p.run);
      if (editPlaceholders.length > 0) {
        const editRuns = s.editRuns.filter((run) => !placeholderIds.has(run.id));
        for (const run of editPlaceholders) placeholderIds.add(run.id);
        next.editRuns = [...editRuns, ...editPlaceholders];
        next.activeVersion = 1 + editRuns.reduce((n, run) => n + run.results.length, 0);
      }
      return next;
    });
    void Promise.all(
      payload.selections.map((sel) =>
        sel.models.length === 0
          ? Promise.resolve(null)
          : routeModel({
              prompt: payload.value,
              outputKind: sel.useCase.kind,
              attachmentKinds: payload.attachments.map((a) => a.kind),
              attachments: payload.attachments,
              models: sel.models,
              engine: r?.engine,
              model: r && reasoningModelFor(r, payload.attachments),
              routingPrompt: opts.routingPrompt,
              signal,
            })
      )
    ).then((results) => {
      if (id !== submitId || signal.aborted) return;
      set(() => ({ routing: false }));
      const latest = getOptions();
      for (const res of results) if (res?.status === "fallback") latest.onRoutingFallback?.(res);
      const routedIds = results.flatMap((res) => (res ? [res.modelId] : []));
      if (latest.onModelIdsChange) latest.onModelIdsChange(routedIds);
      else if (routedIds[0]) latest.onModelChange?.(routedIds[0]);
      start(
        {
          ...payload,
          modelId: routedIds[0] ?? payload.modelId,
          selections: payload.selections.map((sel, i) => ({
            ...sel,
            modelIds: results[i] ? [results[i]!.modelId] : sel.modelIds,
          })),
        },
        signal
      );
    });
  }

  /**
   * Stops the current submit: wire it to Composer's `onAbort`. Its
   * unfinished results turn `"cancelled"` right away, and each engine
   * cancels at the provider where it can (best effort: some providers keep
   * running, and billing, once a request has started).
   */
  function cancel() {
    submitId += 1;
    controller?.abort();
    controller = null;
    const cancelAll = (prev: Run[]) => prev.map((run) => run.results.reduce((acc, r) => cancelResult(acc, r.id), run));
    set((s) => ({ routing: false, runs: cancelAll(s.runs), editRuns: cancelAll(s.editRuns) }));
  }

  /**
   * Rewrites a prompt with the reasoning model, worded for its `field` and
   * `mode` (the Composer passes both to `onEnhance`, so `onEnhance={enhance}`
   * rewrites for the use case on screen). Only offer it when `reasoning()` is set.
   */
  async function enhance(value: string, field?: ComposerPromptField, mode?: GenerationUseCase): Promise<string> {
    const r = reasoning();
    if (!r) throw new Error("[chai-ui] Enhance needs a reasoning engine and model.");
    set(() => ({ enhancing: true }));
    try {
      const prompt = (getOptions().enhancePrompt ?? buildEnhancePrompt)(value, mode ?? state.runs[0]?.request.mode, field);
      const { src } = await r.engine.generate({ modelId: r.model, prompt, attachments: [] });
      return src;
    } finally {
      set(() => ({ enhancing: false }));
    }
  }

  const setActiveVersion = (activeVersion: number) => set(() => ({ activeVersion }));
  const setRegions = (regions: EditRegion[]) => set(() => ({ regions }));

  /**
   * The `EditCard` props for a state and the current `editImage`, or `null`
   * without one. Pure, so a binding can call it while rendering with that
   * render's options.
   */
  function edit(s: ComposerState, editImage: DroppedMedia | null | undefined): ComposerEdit | null {
    const image = imageOnly(editImage);
    if (!image) return null;
    const current = forImage(s, image);
    const versions = versionsOf(current, image);
    return {
      versions,
      activeVersion: Math.min(current.activeVersion, versions.length - 1),
      onActiveVersionChange: setActiveVersion,
      regions: current.regions,
      onRegionsChange: setRegions,
    };
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    submit,
    cancel,
    enhance,
    edit,
    reasoning,
  };
}

export type ComposerStore = ReturnType<typeof createComposerStore>;

const warned = new Set<string>();
/** One console warning per message per page load. */
function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(message);
}

/** Auto-select is on with no reasoning model to route with. */
export function warnNoReasoningOnce(consequence: string) {
  warnOnce(
    `[chai-ui] Auto-select model is on, but there's no reasoning model, so ${consequence}. Wrap your app in <ChaiProvider> to route with one.`
  );
}
