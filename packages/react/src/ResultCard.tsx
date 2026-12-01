import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  downloadFilename,
  downloadMedia,
  downloadText,
  highlightCode,
  parseReply,
  textDownload,
  formatAspectRatio,
  formatCost,
  formatDuration,
  formatTokens,
  resultCardEvents,
  resultModelLabel,
  shareMedia,
  type ChaiEvent,
  type ModelOption,
  type Result,
  type ReplySegment,
} from "@chai-ui/core";
import { Pagination } from "./primitives/Pagination.js";
import { CheckIcon, CheckSymbolIcon, DataObjectIcon, DownloadIcon, ExpandIcon, ShareIcon, ThumbUpIcon, ThumbDownIcon, RefreshIcon, CopyIcon } from "./icons.js";
import { PageSlide, usePageSlide } from "./page-slide.js";

/**
 * ResultCard's complement to Composer bar, and the last stop in the
 * pipeline: by design there's no "use as input" action feeding a result
 * back into a Composer.
 *
 * Renders the results from one prompt (reference: Figma "08 Result from
 * Composer Bar") — a single result, or paginated through several (the
 * "Image - Paginated" state) when more than one is handed in. That's a
 * different thing from the still-unscoped plural `Results` grid/stack/
 * carousel container — this card
 * only ever shows what came back from one prompt, one candidate at a time,
 * never a grid of separate prompts/history.
 */

// --- Public types ------------------------------------------------------------

/** One row in the "more" (⋯) menu, for app-specific actions (e.g. "Flag content"). ResultCard can't implement any of them — every one of these just fires `onAction` with this `id`. */
export interface ResultCardMoreAction {
  id: string;
  label: string;
  icon?: ReactNode;
}

export type ResultCardVote = "like" | "dislike" | null;

export interface ResultCardProps {
  /** The results from one prompt — `results[0]` if there's only one, paginated internally if more. */
  results: Result[];
  /**
   * Fixed width in px — defaults to 375 (the Figma mock's own width), not
   * to the displayed media's actual pixel dimensions. The card's own
   * footprint has to stay predictable for whatever app it's embedded in;
   * a real generated image could be anywhere from a few hundred to a few
   * thousand pixels wide, and this card was never meant to render at that
   * native size — that's what the "Expand" button is for. Height still
   * follows the media's own aspect ratio at this width (see
   * `.chai-result-card`'s own CSS comment) — only the width is fixed.
   */
  width?: number;
  /** Max height in px of a text result before it scrolls — defaults to 400. Text results are often long; the card stays a predictable size and the text scrolls inside it. */
  textMaxHeight?: number;
  /** The request's source prompt — shown read-only (copiable, not editable) on the flipped info side. */
  prompt: string;
  /** Alt text for a generated image. Defaults to `prompt`, which describes what was asked for. */
  altText?: (result: Result) => string;
  /** Resolves `Result.modelId` to a human-readable label (reference: "GPT-4o Image Pro", not a raw id) — falls back to the raw id when not found. Shown on the info side, and beside the page dots when there are several results. */
  models?: ModelOption[];
  /**
   * Resolves a result's vote, if any — controlled, not tracked by
   * ResultCard itself: what a vote means is the app's policy. A function, not a single flat value: pagination
   * is internal to this component (not a prop the host controls — see
   * `results`'s own doc comment), so a host can't know in advance which
   * result is currently paginated-to in order to hand back the right one.
   */
  getVote?: (result: Result) => ResultCardVote;
  /**
   * Fires for every action this card can trigger: `"like"` / `"dislike"`
   * (always fires the plain vote name, even to toggle one back off — the
   * app decides what re-clicking an already-active vote means, same as it
   * decides what the vote itself means), `"download"`, `"share"`,
   * `"copy-prompt"`, `"retry"` (expected to re-run the exact same model
   * call), or one of
   * `moreActions`' own ids.
   */
  onAction: (action: string, result: Result) => void;
  /** Configurable extra items in the "more" menu (reference: Figma "Result Card - More menu expanded") — entirely up to the host. Omit to hide the "more" button entirely. */
  moreActions?: ResultCardMoreAction[];
  disabled?: boolean;
  /**
   * Front-end analytics: a result appearing (done or failed), result
   * actions, paging and opening the details side, one `ChaiEvent` each:
   * `onEvent={(e) => posthog.capture(e.name, e.properties)}`.
   */
  onEvent?: (event: ChaiEvent) => void;
}

// --- Component ------------------------------------------------------------

export function ResultCard({
  results,
  width,
  textMaxHeight,
  prompt,
  altText,
  models,
  getVote,
  onAction,
  moreActions,
  disabled,
  onEvent,
}: ResultCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  // Each result reports once, the first time it's shown done or failed.
  const shownIds = useRef(new Set<string>());
  useEffect(() => {
    for (const r of results) {
      if ((r.status === "done" || r.status === "error") && !shownIds.current.has(r.id)) {
        shownIds.current.add(r.id);
        onEvent?.(resultCardEvents.shown(r.status, r.output?.kind, results.length));
      }
    }
  }, [results, onEvent]);
  const [flipped, setFlipped] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [mediaExpanded, setMediaExpanded] = useState(false);
  // Not part of `Result` (no engine reports generated-media dimensions
  // today) — measured client-side off the loaded `<img>`/`<video>` itself
  // (`naturalWidth`/`naturalHeight`, `videoWidth`/`videoHeight`) purely to
  // back the info side's aspect-ratio chip. Kept with the id of the result
  // it was measured from, so after pagination a stale ratio from the
  // *previous* result can't flash before the new media finishes loading.
  const [measured, setMeasured] = useState<{ id: string; width: number; height: number } | null>(null);
  const videoTimeRef = useRef(0);
  // The face that's turned away is `inert`, so its buttons can't be tabbed
  // to. Set as a DOM property: React 18 and 19 treat the `inert` attribute
  // differently.
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (frontRef.current) frontRef.current.inert = flipped;
    if (backRef.current) backRef.current.inert = !flipped;
  });

  // Flipping moves focus to the side now showing, so a keyboard user isn't
  // left on a button that just turned away. Skipped on first render.
  const wasFlipped = useRef(flipped);
  useEffect(() => {
    if (wasFlipped.current === flipped) return;
    wasFlipped.current = flipped;
    const target = flipped
      ? backRef.current?.querySelector<HTMLElement>('[aria-label="Close details"]')
      : frontRef.current?.querySelector<HTMLElement>('[aria-label="Show details"]');
    target?.focus();
  }, [flipped]);

  // The expanded view is a modal dialog: focus moves in, Tab stays inside,
  // Escape closes, and focus returns to what opened it.
  const overlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mediaExpanded) return;
    overlayRef.current?.querySelector<HTMLElement>(".chai-result-card__collapse")?.focus();
    // On close, back to Expand, the only way in. Looked up at close time:
    // the card re-renders its media buttons while expanded.
    const front = frontRef.current;
    return () => front?.querySelector<HTMLElement>('[aria-label="Expand"]')?.focus();
  }, [mediaExpanded]);

  function handleOverlayKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      setMediaExpanded(false);
      return;
    }
    if (e.key !== "Tab") return;
    const focusable = [
      ...e.currentTarget.querySelectorAll<HTMLElement>('button, [tabindex="0"], a[href], input, video[controls]'),
    ].filter((el) => !el.hasAttribute("disabled"));
    if (focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  // State, not a ref: the player reads it while rendering, and it only
  // changes on play/pause.
  const [videoWasPlaying, setVideoWasPlaying] = useState(false);
  const clampedIndex = Math.min(activeIndex, Math.max(0, results.length - 1));
  const result = results[clampedIndex];

  const mediaDims = measured && measured.id === result?.id ? measured : null;
  // Paging slides, with the last image sliding out (other kinds just slide in).
  const { slide, endSlide } = usePageSlide(
    result?.id,
    clampedIndex,
    result?.output?.kind === "image" ? result.output.src : undefined
  );

  if (!result) return null;

  const vote = getVote?.(result) ?? null;
  const modelLabel = resultModelLabel(result, models);
  const duration = formatDuration(result.durationMs);
  const cost = formatCost(result.usage?.costUsd);
  const tokens = formatTokens(result.usage?.totalTokens);
  const aspectRatio = mediaDims ? formatAspectRatio(mediaDims.width, mediaDims.height) : undefined;

  // Arrow expressions, not function declarations — a hoisted declaration
  // doesn't inherit the `if (!result) return null;` narrowing above (a
  // known TS limitation, not stylistic), so every one of these closing
  // over `result` needs to be an expression instead.
  const goTo = (index: number) => {
    const next = Math.max(0, Math.min(results.length - 1, index));
    if (next !== clampedIndex) onEvent?.(resultCardEvents.paged(next, results.length));
    setActiveIndex(next);
  };

  const act = (action: string, r: Result) => {
    onEvent?.(resultCardEvents.action(action));
    onAction(action, r);
  };

  const handleCopyPrompt = () => {
    navigator.clipboard?.writeText(prompt).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    act("copy-prompt", result);
  };

  const handleDownload = async () => {
    // A text result's `src` is the text itself, not a URL: save it as a
    // file (one code block as code in its language).
    if (result.output?.kind === "text") downloadText(textDownload(result.id, result.output.src));
    else if (result.output) {
      await downloadMedia(result.output.src, downloadFilename(result.id, result.output.kind, result.output.src));
    }
    act("download", result);
  };

  const handleShare = async () => {
    // With no share sheet the link is copied; say so, or the click looks like nothing happened.
    if (result.output && (await shareMedia(result.output.src, result.output.kind)) === "copied") {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1500);
    }
    act("share", result);
  };

  const isVideo = result.output?.kind === "video";
  const paginated = results.length > 1;
  // An image or video runs under a dark fade into the bar; text, audio and
  // status pages keep the plain surface.
  const overMedia = result.output?.kind === "image" || isVideo;

  return (
    <>
      <div
        className={`chai-result-card${flipped ? " chai-result-card--flipped" : ""}`}
        style={
          {
            ...(width != null && { "--chai-result-card-width": `${width}px` }),
            ...(textMaxHeight != null && { "--chai-result-card-text-max-height": `${textMaxHeight}px` }),
          } as CSSProperties
        }
      >
        <div className="chai-result-card__inner">
          <div
            ref={frontRef}
            className={`chai-result-card__face chai-result-card__front${paginated ? " chai-result-card__front--paginated" : ""}`}
            aria-hidden={flipped}
          >
            <div className="chai-result-card__media-frame">
              <PageSlide slide={slide} onEnd={endSlide} className="chai-result-card__media-page">
                <ResultMedia
                  result={result}
                  alt={altText?.(result) ?? prompt}
                  disabled={disabled}
                  mediaExpanded={mediaExpanded}
                  onDownload={handleDownload}
                  onCopyCode={() => act("copy-code", result)}
                  onShare={handleShare}
                  linkCopied={linkCopied}
                  onExpand={() => setMediaExpanded(true)}
                  onDimensions={(w, h) => setMeasured({ id: result.id, width: w, height: h })}
                  videoTimeRef={videoTimeRef}
                  videoWasPlaying={videoWasPlaying}
                  onVideoPlayingChange={setVideoWasPlaying}
                />
              </PageSlide>
              {paginated && overMedia && <div className="chai-card-fade" />}
            </div>

            {/* With several results, the page dots are the card's last row,
                centred, with the model that made this page on the left. */}
            {paginated && (
              <div className={`chai-card-pager-bar${overMedia ? " chai-card-pager-bar--over-media" : ""}`}>
                <span className="chai-card-pager-label">{modelLabel}</span>
                <Pagination count={results.length} index={clampedIndex} onChange={goTo} label="Results" disabled={disabled} />
              </div>
            )}

            {/* Floating over the bottom of the media: votes and retry in one
                pill, details on the right. */}
            <div className={`chai-card-bottom${overMedia ? "" : " chai-card-bottom--on-surface"}`}>
              <div className="chai-card-actions">
                <div className="chai-card-pill">
                  <ResultIconButton
                    variant="pill"
                    label="Like"
                    active={vote === "like"}
                    disabled={disabled}
                    onClick={() => act("like", result)}
                  >
                    <ThumbUpIcon />
                  </ResultIconButton>
                  <ResultIconButton
                    variant="pill"
                    label="Dislike"
                    active={vote === "dislike"}
                    disabled={disabled}
                    onClick={() => act("dislike", result)}
                  >
                    <ThumbDownIcon />
                  </ResultIconButton>
                  <ResultIconButton variant="pill" label="Retry" disabled={disabled} onClick={() => act("retry", result)}>
                    <RefreshIcon />
                  </ResultIconButton>
                  {moreActions && moreActions.length > 0 && (
                    <MoreMenu
                      actions={moreActions}
                      open={moreOpen}
                      onOpenChange={setMoreOpen}
                      disabled={disabled}
                      onSelect={(action) => act(action.id, result)}
                    />
                  )}
                </div>
                <ResultIconButton variant="round" label="Show details" disabled={disabled} onClick={() => {
                  onEvent?.(resultCardEvents.infoOpened());
                  setFlipped(true);
                }}>
                  <InfoIcon />
                </ResultIconButton>
              </div>
            </div>
          </div>

        <div ref={backRef} className="chai-result-card__face chai-result-card__back" aria-hidden={!flipped}>
          <button
            type="button"
            className="chai-result-card__close"
            aria-label="Close details"
            onClick={() => setFlipped(false)}
          >
            <CloseIcon />
          </button>

          <div className="chai-result-card__prompt-box">
            <p className="chai-result-card__prompt-text">{prompt}</p>
            <button
              type="button"
              className="chai-result-card__copy"
              aria-label={copied ? "Copied" : "Copy prompt"}
              title={copied ? "Copied" : "Copy prompt"}
              onClick={handleCopyPrompt}
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
            </button>
          </div>

          <div className="chai-result-card__chips">
            <span className="chai-result-card__chip">{modelLabel}</span>
            {tokens && <span className="chai-result-card__chip">{tokens}</span>}
            {cost && <span className="chai-result-card__chip">{cost}</span>}
            {duration && <span className="chai-result-card__chip">{duration}</span>}
            {aspectRatio && <span className="chai-result-card__chip">{aspectRatio}</span>}
            {/* The builder's own backend checks (reference: the mock's green
                "Evaluation" chip) — pass green with a check, fail red with a
                cross, so the verdict never relies on color alone. */}
            {result.evaluations?.map((evaluation) => (
              <span
                key={evaluation.id}
                className={`chai-result-card__chip chai-result-card__chip--evaluation chai-result-card__chip--${
                  evaluation.passed ? "passed" : "failed"
                }`}
                title={`${evaluation.label}: ${evaluation.passed ? "passed" : "failed"}`}
              >
                {evaluation.passed ? <CheckIcon /> : <CloseIcon />}
                {evaluation.label}
                <span className="chai-visually-hidden">{evaluation.passed ? ", passed" : ", failed"}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      </div>

      {/*
       * The expanded-media overlay (image or video — by design, keep the same explicit "expand" affordance for
       * images too, rather than only video, since an image's own surface
       * isn't a reliable/universal "click to enlarge" gesture on its own)
       * is a sibling of `.chai-result-card` itself, not a descendant —
       * `.chai-result-card` sets `perspective` for the flip animation, and
       * *any* element with `perspective` (like `transform`) becomes a new
       * containing block for its `position: fixed` descendants. An overlay
       * nested inside it would be "fixed" relative to the card's own box,
       * not the viewport — confirmed via a real screenshot during this
       * build (it covered only the card's own area, sidebar and page
       * content still visible around it). Escaping the subtree entirely is
       * what actually fixes it, not a z-index or position tweak.
       *
       * This does mean the expanded `<video>` is a different DOM element
       * from the inline one (remounts, doesn't just get repositioned) —
       * `videoTimeRef`/`videoWasPlaying` are what carry current time and
       * play state across that swap so it doesn't visibly reset. An image
       * has no such state to carry, so it's just rendered twice (inline +
       * overlay) with no special handling — cheap, no decode/playback cost
       * the way a second `<video>` would have.
       */}
      {mediaExpanded && result.output && (result.output.kind === "image" || isVideo) && (
        <div
          ref={overlayRef}
          className="chai-result-card__expand-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={isVideo ? "Expanded video" : "Expanded image"}
          onKeyDown={handleOverlayKeyDown}
        >
          <div
            className="chai-result-card__expand-scrim"
            role="presentation"
            onClick={() => setMediaExpanded(false)}
          />
          <div className="chai-result-card__expand-frame">
            {isVideo ? (
              <ResultVideoPlayer
                src={result.output.src}
                expanded
                timeRef={videoTimeRef}
                wasPlaying={videoWasPlaying}
                onPlayingChange={setVideoWasPlaying}
              />
            ) : (
              <img className="chai-result-card__image" src={result.output.src} alt={altText?.(result) ?? prompt} />
            )}
            <button
              type="button"
              className="chai-result-card__collapse"
              aria-label="Collapse"
              onClick={() => setMediaExpanded(false)}
            >
              <CloseIcon />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// --- Media (image / video / audio / text, by status) ------------------------------------------------------------

function ResultMedia({
  result,
  alt,
  disabled,
  mediaExpanded,
  onDownload,
  onCopyCode,
  onShare,
  linkCopied,
  onExpand,
  onDimensions,
  videoTimeRef,
  videoWasPlaying,
  onVideoPlayingChange,
}: {
  result: Result;
  alt: string;
  disabled?: boolean;
  mediaExpanded: boolean;
  onDownload: () => void;
  onCopyCode: () => void;
  onShare: () => void;
  linkCopied: boolean;
  onExpand: () => void;
  onDimensions: (width: number, height: number) => void;
  videoTimeRef: React.MutableRefObject<number>;
  videoWasPlaying: boolean;
  onVideoPlayingChange: (playing: boolean) => void;
}) {
  const isVideo = result.output?.kind === "video";
  const isImage = result.output?.kind === "image";
  // "Running with output" is a text result streaming in (see `streamResult`
  // in @chai-ui/core) — show the partial text, not the spinner.
  const streaming = result.status === "running" && result.output?.kind === "text";

  if ((result.status === "queued" || result.status === "running") && !streaming) {
    return (
      <div className="chai-result-card__media chai-result-card__media--pending">
        <span className="chai-result-card__spinner" role="img" aria-label={result.status === "running" ? "Running" : "Queued"} />
      </div>
    );
  }

  // Stopped before any output: say so. A streamed text result that was
  // stopped keeps its partial text and renders below like any other.
  if (result.status === "cancelled" && !result.output) {
    return (
      <div className="chai-result-card__media chai-result-card__media--cancelled">
        <p className="chai-result-card__cancelled-text">Stopped</p>
      </div>
    );
  }

  if (result.status === "error") {
    return (
      <div className="chai-result-card__media chai-result-card__media--error">
        <p className="chai-result-card__error-text">{result.error?.message ?? "Something went wrong."}</p>
      </div>
    );
  }

  if (!result.output) return <div className="chai-result-card__media" />;

  return (
    <div
      className={`chai-result-card__media${
        result.output.kind === "audio" || result.output.kind === "text"
          ? " chai-result-card__media--fixed-height"
          : ""
      }`}
    >
      {result.output.kind === "video" ? (
        mediaExpanded ? (
          // The real, playing `<video>` lives in the expand overlay (a
          // sibling of the whole card — see that overlay's own comment for
          // why) while it's open; this card face just shows a plain
          // frozen frame in its place so the layout doesn't collapse.
          <img className="chai-result-card__image" src={result.output.src} alt="" />
        ) : (
          <ResultVideoPlayer
            src={result.output.src}
            timeRef={videoTimeRef}
            wasPlaying={videoWasPlaying}
            onPlayingChange={onVideoPlayingChange}
            onDimensions={onDimensions}
          />
        )
      ) : result.output.kind === "audio" ? (
        <audio className="chai-result-card__audio" src={result.output.src} controls />
      ) : result.output.kind === "text" ? (
        <ResultText text={result.output.src} streaming={streaming} onCopyCode={onCopyCode} />
      ) : (
        <img
          className="chai-result-card__image"
          src={result.output.src}
          alt={alt}
          onLoad={(e) => {
            const el = e.currentTarget;
            onDimensions(el.naturalWidth, el.naturalHeight);
          }}
        />
      )}

      {!mediaExpanded && !streaming && (
      <div className="chai-card-top chai-card-top--end">
        <ResultIconButton variant="top" label="Download" disabled={disabled} onClick={onDownload}>
          <DownloadIcon />
        </ResultIconButton>
        <ResultIconButton variant="top" label={linkCopied ? (result.output?.kind === "text" ? "Text copied" : "Link copied") : "Share"} disabled={disabled} onClick={onShare}>
          {linkCopied ? <CheckSymbolIcon /> : <ShareIcon />}
        </ResultIconButton>
        {(isVideo || isImage) && (
          <ResultIconButton variant="top" label="Expand" disabled={disabled} onClick={onExpand}>
            <ExpandIcon />
          </ResultIconButton>
        )}
      </div>
      )}
    </div>
  );
}

/**
 * A text result, streaming or finished. One element for both states, so the
 * scroll position survives the moment a stream completes. Past its max
 * height it scrolls; while streaming it follows the newest text, unless the
 * person has scrolled up to read, in which case it stays where they are.
 */
function ResultText({ text, streaming, onCopyCode }: { text: string; streaming: boolean; onCopyCode: () => void }) {
  const ref = useRef<HTMLDivElement & HTMLParagraphElement>(null);
  const followRef = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (el && streaming && followRef.current) el.scrollTop = el.scrollHeight;
  }, [text, streaming]);

  const segments = parseReply(text);
  const hasCode = segments.some((s) => s.type === "code");
  const className = `chai-result-card__text-output${hasCode ? " chai-result-card__text-output--code" : ""}${streaming ? " chai-result-card__text-output--streaming" : ""}`;
  const scrollProps = {
    ref,
    className,
    // Screen readers wait for the finished text instead of announcing every chunk.
    "aria-busy": streaming,
    // Keyboard users can scroll a long answer.
    tabIndex: 0,
    onScroll: (e: React.UIEvent<HTMLElement>) => {
      const el = e.currentTarget;
      followRef.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
    },
  };

  // Plain text stays one paragraph. A reply with code shows its prose as
  // text and each fenced block as a code block, in the model's order.
  if (!hasCode) return <p {...scrollProps}>{text}</p>;
  return (
    <div {...scrollProps}>
      {segments.map((segment, i) =>
        segment.type === "prose" ? (
          <p key={i} className="chai-result-card__prose">
            {segment.text}
          </p>
        ) : (
          <CodeBlock key={i} segment={segment} streaming={streaming} onCopy={onCopyCode} />
        )
      )}
    </div>
  );
}

/** One fenced block: a header with its language and Copy, then the code, colored once the block is complete. */
function CodeBlock({ segment, streaming, onCopy }: { segment: Extract<ReplySegment, { type: "code" }>; streaming: boolean; onCopy: () => void }) {
  // The colored HTML belongs to the code it was made from: a block still
  // streaming, or one whose code changed, shows plain code until it's redone.
  const [highlighted, setHighlighted] = useState<{ code: string; html: string | null } | null>(null);
  const [copied, setCopied] = useState(false);
  const ready = segment.complete && !streaming;
  const html = ready && highlighted?.code === segment.code ? highlighted.html : null;

  useEffect(() => {
    if (!ready) return;
    let live = true;
    void highlightCode(segment.code, segment.language).then((h) => live && setHighlighted({ code: segment.code, html: h }));
    return () => {
      live = false;
    };
  }, [ready, segment.code, segment.language]);

  const copy = () => {
    navigator.clipboard?.writeText(segment.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    onCopy();
  };

  return (
    <div className="chai-code-block">
      <div className="chai-code-block__header">
        <span className="chai-code-block__icon">
          <DataObjectIcon />
        </span>
        <span className="chai-code-block__language">{segment.label}</span>
        <button type="button" className="chai-code-block__copy" aria-label={copied ? "Copied" : `Copy ${segment.label} code`} onClick={copy}>
          {copied ? <CheckSymbolIcon /> : <CopyIcon />}
        </button>
      </div>
      <pre className="chai-code-block__body">
        {/* highlight.js escapes the code, so its HTML is safe to insert. */}
        {html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{segment.code}</code>}
      </pre>
    </div>
  );
}

/**
 * A real `<video>` element plus custom play/pause + scrubber chrome built
 * on its own playback API (`currentTime`, `duration`, the `timeupdate`
 * event) — not the browser's native `controls` UI (reads as a different,
 * heavier chrome than the mock's slim in-card scrubber) and not a
 * from-scratch player (nothing here decodes or renders video itself, the
 * real `<video>` element still does all of that).
 *
 * Used in two different mount points (inline in the card, and again in the
 * expand overlay — see that overlay's own comment on why it can't just be
 * the same element repositioned) — `timeRef`/`wasPlaying` are what let
 * whichever one mounts pick up exactly where the other left off: seeded on
 * mount, kept live on every timeupdate/play/pause so the *other* instance
 * has an up-to-date value whenever it mounts next.
 */
function ResultVideoPlayer({
  src,
  expanded,
  timeRef,
  wasPlaying,
  onPlayingChange,
  onDimensions,
}: {
  src: string;
  expanded?: boolean;
  timeRef: React.MutableRefObject<number>;
  wasPlaying: boolean;
  onPlayingChange: (playing: boolean) => void;
  onDimensions?: (width: number, height: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(wasPlaying);
  const [progress, setProgress] = useState(0);

  function togglePlay() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) el.play();
    else el.pause();
  }

  function handleScrub(e: React.MouseEvent<HTMLDivElement>) {
    const el = videoRef.current;
    if (!el || !el.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    el.currentTime = ratio * el.duration;
  }

  // Keyboard seeking, the slider pattern: arrows move 5s, Home/End jump.
  function handleScrubKey(e: React.KeyboardEvent<HTMLDivElement>) {
    const el = videoRef.current;
    if (!el || !el.duration) return;
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
    if (step != null) el.currentTime = Math.min(el.duration, Math.max(0, el.currentTime + step));
    else if (e.key === "Home") el.currentTime = 0;
    else if (e.key === "End") el.currentTime = el.duration;
    else return;
    e.preventDefault();
  }

  return (
    <>
      <video
        ref={videoRef}
        className="chai-result-card__video"
        src={src}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          el.currentTime = timeRef.current;
          if (wasPlaying) el.play().catch(() => {});
          onDimensions?.(el.videoWidth, el.videoHeight);
        }}
        onPlay={() => {
          setPlaying(true);
          onPlayingChange(true);
        }}
        onPause={() => {
          setPlaying(false);
          onPlayingChange(false);
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          timeRef.current = el.currentTime;
          if (el.duration) setProgress(el.currentTime / el.duration);
        }}
      />
      {/* One control over the whole video: click, or Tab then Space/Enter, to
          play or pause. The round Play badge is just its paused look. */}
      <button
        type="button"
        className="chai-result-card__video-toggle"
        aria-label={playing ? "Pause" : "Play"}
        onClick={togglePlay}
      >
        {!playing && (
          <span className="chai-result-card__play">
            <PlayIcon />
          </span>
        )}
      </button>
      <div
        className={`chai-result-card__scrubber${expanded ? " chai-result-card__scrubber--expanded" : ""}`}
        role="slider"
        tabIndex={0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-valuetext={`${Math.round(progress * 100)}%`}
        onClick={handleScrub}
        onKeyDown={handleScrubKey}
      >
        <div className="chai-result-card__scrubber-fill" style={{ width: `${progress * 100}%` }} />
      </div>
    </>
  );
}

// --- Shared icon button (the hover circle — reference: the design note that the "like" button's hover treatment in the mock applies to every small icon button on the card) ------------------------------------------------------------

const ICON_BUTTON_CLASS = { top: "chai-card-top-btn", pill: "chai-card-pill-btn", round: "chai-card-round" } as const;

function ResultIconButton({
  children,
  variant,
  label,
  active,
  disabled,
  onClick,
}: {
  children: ReactNode;
  /** Where it floats: in a dark group along the top, in the light pill, or the round button on the right. */
  variant: "top" | "pill" | "round";
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`${ICON_BUTTON_CLASS[variant]}${active ? " chai-card-pill-btn--active" : ""}`}
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

// --- More menu (reference: Figma "Result Card - More menu expanded") — same hand-rolled positioned-popover pattern Composer.tsx's own ComposerAttachMenu documents, for the same reason (needs to live inline under its own trigger). ------------------------------------------------------------

function MoreMenu({
  actions,
  open,
  onOpenChange,
  disabled,
  onSelect,
}: {
  actions: ResultCardMoreAction[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled?: boolean;
  onSelect: (action: ResultCardMoreAction) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) onOpenChange(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <div className="chai-result-card__more" ref={rootRef}>
      <ResultIconButton variant="pill" label="More" active={open} disabled={disabled} onClick={() => onOpenChange(!open)}>
        <MoreHorizIcon />
      </ResultIconButton>
      {open && (
        <ul className="chai-result-card__more-menu" role="menu">
          {actions.map((action) => (
            <li key={action.id} role="none">
              <button
                type="button"
                role="menuitem"
                className="chai-result-card__more-menu-item"
                onClick={() => {
                  onOpenChange(false);
                  onSelect(action);
                }}
              >
                {action.icon && <span className="chai-result-card__more-menu-icon">{action.icon}</span>}
                {action.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// --- Icons ------------------------------------------------------------
// Traced from the design's exported assets ("Result from Composer Bar") — same "trace and inline as a
// currentColor component" convention Composer.tsx documents, icons aren't
// shared across files yet in this codebase. `PlayIcon`/`PauseIcon`/
// `ExpandIcon` aren't in the mock itself (its video state has no separate
// play-button layer — the triangle in the reference screenshot is baked
// into that frame's placeholder photo, not a real asset) — real Material
// Symbols glyphs / a simple hand-drawn corner-bracket mark instead.




function MoreHorizIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6.41473 14C5.86473 14 5.3939 13.8042 5.00223 13.4125C4.61056 13.0208 4.41473 12.55 4.41473 12C4.41473 11.45 4.61056 10.9792 5.00223 10.5875C5.3939 10.1958 5.86473 10 6.41473 10C6.96473 10 7.43556 10.1958 7.82723 10.5875C8.2189 10.9792 8.41473 11.45 8.41473 12C8.41473 12.55 8.2189 13.0208 7.82723 13.4125C7.43556 13.8042 6.96473 14 6.41473 14ZM12.4147 14C11.8647 14 11.3939 13.8042 11.0022 13.4125C10.6106 13.0208 10.4147 12.55 10.4147 12C10.4147 11.45 10.6106 10.9792 11.0022 10.5875C11.3939 10.1958 11.8647 10 12.4147 10C12.9647 10 13.4356 10.1958 13.8272 10.5875C14.2189 10.9792 14.4147 11.45 14.4147 12C14.4147 12.55 14.2189 13.0208 13.8272 13.4125C13.4356 13.8042 12.9647 14 12.4147 14ZM18.4147 14C17.8647 14 17.3939 13.8042 17.0022 13.4125C16.6106 13.0208 16.4147 12.55 16.4147 12C16.4147 11.45 16.6106 10.9792 17.0022 10.5875C17.3939 10.1958 17.8647 10 18.4147 10C18.9647 10 19.4356 10.1958 19.8272 10.5875C20.2189 10.9792 20.4147 11.45 20.4147 12C20.4147 12.55 20.2189 13.0208 19.8272 13.4125C19.4356 13.8042 18.9647 14 18.4147 14Z"
        fill="currentColor"
      />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path
        d="M10.0833 6.41667H11.9167V8.25H10.0833V6.41667ZM10.0833 10.0833H11.9167V15.5833H10.0833V10.0833ZM11 1.83333C5.94 1.83333 1.83333 5.94 1.83333 11C1.83333 16.06 5.94 20.1667 11 20.1667C16.06 20.1667 20.1667 16.06 20.1667 11C20.1667 5.94 16.06 1.83333 11 1.83333ZM11 18.3333C6.9575 18.3333 3.66667 15.0425 3.66667 11C3.66667 6.9575 6.9575 3.66667 11 3.66667C15.0425 3.66667 18.3333 6.9575 18.3333 11C18.3333 15.0425 15.0425 18.3333 11 18.3333Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M14 1.41L12.59 0L7 5.59L1.41 0L0 1.41L5.59 7L0 12.59L1.41 14L7 8.41L12.59 14L14 12.59L8.41 7L14 1.41Z"
        fill="currentColor"
      />
    </svg>
  );
}


/** Real Material Symbols "play_arrow" (viewBox `0 -960 960 960`) — not in the mock itself, see this section's own header comment. */
function PlayIcon() {
  return (
    <svg viewBox="0 -960 960 960" aria-hidden="true">
      <path d="M320-200v-560l440 280-440 280Z" fill="currentColor" />
    </svg>
  );
}

/** Self-drawn corner-bracket mark, not a recalled/traced icon-set glyph (the mock has no "expand" asset to trace — see this section's own header comment) — four independent strokes, deliberately simple so its geometry is obviously correct rather than a compound path that's hard to eyeball. */
