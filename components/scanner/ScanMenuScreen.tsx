"use client";

import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  FileUp,
  Link2,
  Loader2,
} from "lucide-react";
import {
  INCOMPLETE_MENU_NOTICE,
  SOURCE_COMPLETENESS_LABELS,
  type MenuAnalysisResult,
} from "@/types";
import { SAMPLE_SCAN_RESULT } from "@/lib/mocks/sample-data";
import { SOURCE_TYPE_LABELS } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { SampleDataBanner } from "@/components/common/SampleDataBanner";
import { SafetyBanner } from "@/components/common/SafetyBanner";
import { DishListRow } from "@/components/menus/DishListRow";

type InputMode = "camera" | "upload" | "url";
type PreviewState = "idle" | "result" | "processing" | "error" | "empty";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export function ScanMenuScreen() {
  const [inputMode, setInputMode] = useState<InputMode>("camera");
  const [previewState, setPreviewState] = useState<PreviewState>("idle");
  const [menuUrl, setMenuUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    sizeLabel: string;
  } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError(null);
    setActionNotice(null);
    const file = event.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setSelectedFile(null);
      setValidationError(
        "File exceeds the 4 MB upload limit. Take a closer photo or compress the PDF (max 6 pages).",
      );
      return;
    }
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel =
      sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    setSelectedFile({ name: file.name, sizeLabel });
  };

  const handleUrlSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);
    setActionNotice(null);
    const trimmed = menuUrl.trim();
    if (!trimmed) {
      setValidationError("Paste a public menu or allergen chart URL.");
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        setValidationError("Only http:// and https:// URLs are supported.");
        return;
      }
    } catch {
      setValidationError("Enter a valid URL starting with https://.");
      return;
    }
    setActionNotice(
      "URL fetching and Gemini analysis connect in Milestone 5. Showing a sample preview below.",
    );
    setPreviewState("result");
  };

  return (
    <div className="space-y-4">
      <SampleDataBanner />
      <SafetyBanner />

      <section aria-labelledby="scan-heading" className="space-y-1">
        <h1
          id="scan-heading"
          className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em] text-ink-primary"
        >
          Scan menu
        </h1>
        <p className="text-[14px] leading-5 text-ink-secondary">
          Analyse a printed menu photo, PDF or image upload, or a public menu
          URL.
        </p>
      </section>

      {/* Segmented input mode selector */}
      <div
        role="radiogroup"
        aria-label="Menu input method"
        className="grid grid-cols-3 gap-1 rounded-[8px] border border-border bg-surface-subtle p-1"
      >
        {(
          [
            { id: "camera", label: "Camera", icon: Camera },
            { id: "upload", label: "Upload", icon: FileUp },
            { id: "url", label: "Menu URL", icon: Link2 },
          ] as const
        ).map((tab) => {
          const isSelected = inputMode === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => {
                setInputMode(tab.id);
                setValidationError(null);
                setActionNotice(null);
              }}
              className={cn(
                "flex min-h-[40px] items-center justify-center gap-1.5 rounded-[6px] px-2 text-[13px] font-medium transition-colors duration-150 select-none",
                isSelected
                  ? "border border-border bg-surface text-ink-primary"
                  : "border border-transparent text-ink-secondary hover:text-ink-primary",
              )}
            >
              <Icon className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active input panel */}
      <section className="rounded-[8px] border border-border bg-surface p-4">
        {inputMode === "camera" ? (
          <div className="space-y-3">
            <h2 className="text-[15px] leading-[22px] font-semibold text-ink-primary">
              Photograph a physical menu
            </h2>
            <ul className="list-disc space-y-1 pl-4 text-[13px] leading-[18px] text-ink-secondary">
              <li>Hold flat in steady light to reduce glare and blur.</li>
              <li>Include the allergen key or footnotes if printed.</li>
              <li>Images are compressed before upload and not saved by default.</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setActionNotice(
                  "Live camera capture connects in Milestone 6. Showing a sample preview below.",
                );
                setPreviewState("result");
              }}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[6px] bg-ink-primary px-3 text-[14px] font-medium text-surface transition-opacity duration-150 hover:opacity-90 select-none"
            >
              <Camera className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Open camera</span>
            </button>
          </div>
        ) : null}

        {inputMode === "upload" ? (
          <div className="space-y-3">
            <h2 className="text-[15px] leading-[22px] font-semibold text-ink-primary">
              Upload PDF or menu image
            </h2>
            <p className="text-[13px] leading-[18px] text-ink-secondary">
              Accepts PDF, JPEG, PNG, or WebP up to 4 MB (recommended max 6 PDF
              pages).
            </p>
            <div>
              <label
                htmlFor="menu-file-input"
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-ink-primary px-3 text-[14px] font-medium text-surface transition-opacity duration-150 hover:opacity-90 select-none"
              >
                <FileUp className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Choose file</span>
              </label>
              <input
                id="menu-file-input"
                name="menuFile"
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>

            {selectedFile ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-border bg-surface-subtle px-3 py-2 text-[13px]">
                <span className="min-w-0 truncate text-ink-primary">
                  {selectedFile.name}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-ink-secondary tabular-nums">
                  {selectedFile.sizeLabel}
                </span>
              </div>
            ) : null}

            {selectedFile ? (
              <button
                type="button"
                onClick={() => {
                  setActionNotice(
                    "File extraction via Gemini connects in Milestone 5. Showing a sample preview below.",
                  );
                  setPreviewState("result");
                }}
                className="inline-flex min-h-[38px] w-full items-center justify-center rounded-[6px] border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink-primary hover:bg-surface-subtle select-none"
              >
                Preview sample analysis
              </button>
            ) : null}
          </div>
        ) : null}

        {inputMode === "url" ? (
          <form onSubmit={handleUrlSubmit} className="space-y-3" noValidate>
            <h2 className="text-[15px] leading-[22px] font-semibold text-ink-primary">
              Paste a menu URL
            </h2>
            <p className="text-[13px] leading-[18px] text-ink-secondary">
              Public restaurant web pages or PDF menus only. Social media links
              (Instagram, TikTok) are not scraped.
            </p>
            <div>
              <label
                htmlFor="menu-url-input"
                className="mb-1 block text-[13px] font-medium text-ink-primary"
              >
                Menu URL
              </label>
              <input
                id="menu-url-input"
                name="menuUrl"
                type="url"
                inputMode="url"
                value={menuUrl}
                onChange={(event) => setMenuUrl(event.target.value)}
                placeholder="https://example.com/allergens.pdf"
                className="h-11 w-full rounded-[6px] border border-border-strong bg-surface px-3 text-[14px] text-ink-primary placeholder:text-ink-muted max-sm:text-base focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ink-primary"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-[6px] bg-ink-primary px-3 text-[14px] font-medium text-surface transition-opacity duration-150 hover:opacity-90 select-none"
            >
              Analyse URL
            </button>
          </form>
        ) : null}

        {validationError ? (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-[6px] border border-risk-border bg-risk-surface px-3 py-2 text-[13px] leading-[18px] text-risk-text"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-risk-accent"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">{validationError}</span>
          </p>
        ) : null}

        {actionNotice ? (
          <p
            role="status"
            aria-live="polite"
            className="mt-3 rounded-[6px] border border-border bg-surface-subtle px-3 py-2 text-[12px] leading-4 text-ink-secondary"
          >
            {actionNotice}
          </p>
        ) : null}
      </section>

      {/* Milestone 2 static state preview selector */}
      <section aria-labelledby="preview-states-heading" className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="preview-states-heading"
            className="text-[13px] font-medium text-ink-secondary"
          >
            Preview scan states (Milestone 2)
          </h2>
        </div>

        <div
          role="radiogroup"
          aria-label="Preview scan result states"
          className="flex flex-wrap gap-1.5"
        >
          {(
            [
              { id: "idle", label: "Clear" },
              { id: "result", label: "Sample result" },
              { id: "processing", label: "Processing" },
              { id: "error", label: "Error" },
              { id: "empty", label: "No usable menu" },
            ] as const
          ).map((state) => (
            <button
              key={state.id}
              type="button"
              role="radio"
              aria-checked={previewState === state.id}
              onClick={() => setPreviewState(state.id)}
              className={cn(
                "min-h-[34px] rounded-[6px] border px-2.5 text-[12px] font-medium transition-colors duration-150 select-none",
                previewState === state.id
                  ? "border-ink-primary bg-surface text-ink-primary"
                  : "border-border bg-surface-subtle text-ink-secondary hover:text-ink-primary",
              )}
            >
              {state.label}
            </button>
          ))}
        </div>

        {previewState === "processing" ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[8px] border border-border bg-surface p-4"
          >
            <div className="flex items-center gap-2 text-[14px] font-medium text-ink-primary">
              <Loader2 className="size-4 shrink-0 animate-spin text-ink-secondary" strokeWidth={1.75} aria-hidden="true" />
              <span>Reading uploaded menu image…</span>
            </div>
            <p className="mt-1.5 text-[13px] text-ink-secondary">
              Extracting dish names and ingredients, then applying deterministic
              allergen and halal safety checks.
            </p>
          </div>
        ) : null}

        {previewState === "error" ? (
          <div
            role="alert"
            className="rounded-[8px] border border-risk-border bg-risk-surface p-4 text-[13px] leading-[18px] text-risk-text"
          >
            <div className="flex items-start gap-2">
              <AlertCircle
                className="mt-0.5 size-4 shrink-0 text-risk-accent"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold">Menu source could not be read</p>
                <p>
                  This link returned a JavaScript-only page or blocked automated
                  fetching. Upload a PDF/photo or ask staff for the printed
                  allergen guide.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {previewState === "empty" ? (
          <div className="status-unknown-pattern rounded-[8px] border border-dashed border-unknown-border p-4">
            <p className="text-[14px] font-medium text-ink-primary">
              No usable menu items found
            </p>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">
              No readable dishes, ingredients, or allergen declarations could be
              extracted. Nothing was invented or assumed. Try retaking the photo
              in clearer light or confirm with restaurant staff.
            </p>
          </div>
        ) : null}

        {previewState === "result" ? (
          <ScanResultPreview result={SAMPLE_SCAN_RESULT} />
        ) : null}
      </section>
    </div>
  );
}

function ScanResultPreview({ result }: { result: MenuAnalysisResult }) {
  return (
    <div className="space-y-3">
      <div className="rounded-[8px] border border-border bg-surface p-3.5 text-[13px] leading-[18px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-ink-primary">
            {result.restaurantName}
          </h3>
          <span className="font-mono text-[11px] text-ink-secondary tabular-nums">
            {result.analysedAt}
          </span>
        </div>
        <p className="mt-1 text-ink-secondary">
          {SOURCE_TYPE_LABELS[result.source.sourceType]} ·{" "}
          {result.source.sourceLabel} ·{" "}
          {SOURCE_COMPLETENESS_LABELS[result.source.sourceCompleteness]}
        </p>
      </div>

      {result.source.sourceCompleteness === "description_only" ? (
        <div
          role="note"
          className="flex items-start gap-2 rounded-[6px] border border-caution-border bg-caution-surface px-3 py-2 text-[13px] leading-[18px] text-caution-text"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-caution-accent"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p className="min-w-0 break-words">{INCOMPLETE_MENU_NOTICE}</p>
        </div>
      ) : null}

      <ul className="divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-surface">
        {result.items.map((item) => (
          <DishListRow key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}
