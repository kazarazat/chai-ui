"use client";

import { useState } from "react";
import { useComposer, type ComposerAttachment, type ComposerUseCase } from "@chai-ui/react";
import { Composer } from "./composer";
import { ResultCard } from "./result-card";

const IMAGE: ComposerUseCase = { kind: "image", label: "Image" };

/**
 * A working image-generation page: the prompt bar, the run and the result.
 * It starts on the Image use case; the person picks the model. It runs on
 * Chai's mock engine until you pass a real one, e.g.
 * useComposer({ engine: createFalEngine() }) with the server route from
 * https://chai-ui.com/docs/develop.
 */
export function ImageGeneration() {
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [useCase, setUseCase] = useState<ComposerUseCase | null>(IMAGE);
  const [modelId, setModelId] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<string | null>(null);
  const { run, runs, submit, cancel } = useComposer();
  const results = runs.flatMap((r) => r.results);
  const busy = results.some((r) => r.status === "queued" || r.status === "running");

  return (
    <div className="flex flex-col gap-4">
      <Composer
        value={value}
        onChange={setValue}
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        useCase={useCase}
        onClearUseCase={() => setUseCase(null)}
        onAttachMenuSelect={(action) => {
          if (action === "create-image") setUseCase(IMAGE);
        }}
        modelId={modelId}
        onModelChange={setModelId}
        aspectRatio={aspectRatio}
        onAspectRatioChange={setAspectRatio}
        onSubmit={submit}
        submitting={busy}
        onAbort={cancel}
      />
      {run && <ResultCard results={results} prompt={run.request.prompt} onAction={() => {}} />}
    </div>
  );
}
