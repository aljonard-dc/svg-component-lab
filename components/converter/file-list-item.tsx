"use client";

import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  FileCode2,
  ImageIcon,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import { ConversionOptions } from "@/components/converter/conversion-options";
import { ConversionResult } from "@/components/converter/conversion-result";
import { Button } from "@/components/ui/button";
import { cn, formatFileSize } from "@/lib/utils";
import type {
  ColorStrategy,
  ConverterFileItem,
  ConverterFileStatus,
} from "@/types/converter";

interface FileListItemProps {
  item: ConverterFileItem;
  nameError?: string;
  onColorStrategyChange: (id: string, strategy: ColorStrategy) => void;
  onComponentNameChange: (id: string, value: string) => void;
  onConvert: (id: string) => void;
  onRemove: (id: string) => void;
}

const STATUS_LABELS: Record<ConverterFileStatus, string> = {
  ready: "Ready",
  validating: "Validating…",
  converting: "Converting…",
  completed: "Completed",
  failed: "Failed",
  "preview-only": "Preview only",
};

function StatusIcon({ status }: { status: ConverterFileStatus }) {
  if (status === "validating" || status === "converting") {
    return (
      <LoaderCircle
        aria-hidden="true"
        className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
      />
    );
  }

  if (status === "completed") {
    return <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />;
  }

  if (status === "failed") {
    return <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />;
  }

  if (status === "preview-only") {
    return <ImageIcon aria-hidden="true" className="h-3.5 w-3.5" />;
  }

  return <FileCode2 aria-hidden="true" className="h-3.5 w-3.5" />;
}

export function FileListItem({
  item,
  nameError,
  onColorStrategyChange,
  onComponentNameChange,
  onConvert,
  onRemove,
}: FileListItemProps) {
  const isProcessing =
    item.status === "validating" || item.status === "converting";
  const statusTone =
    item.status === "completed"
      ? "bg-emerald-50 text-emerald-700"
      : item.status === "failed"
        ? "bg-red-50 text-red-700"
        : item.status === "preview-only"
          ? "bg-amber-50 text-amber-700"
          : item.status === "validating" || item.status === "converting"
            ? "bg-blue-50 text-blue-700"
            : "bg-slate-100 text-slate-600";

  return (
    <article
      aria-busy={isProcessing}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {item.kind === "png" && item.previewUrl ? (
              <Image
                alt={`${item.file.name} preview`}
                className="h-full w-full object-contain"
                height={56}
                src={item.previewUrl}
                unoptimized
                width={56}
              />
            ) : (
              <FileCode2
                aria-hidden="true"
                className="h-6 w-6 text-blue-700"
                strokeWidth={1.8}
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-slate-950">
                  {item.file.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {formatFileSize(item.file.size)}
                  {item.dimensions
                    ? ` · ${item.dimensions.width} × ${item.dimensions.height}px`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <span
                  aria-live="polite"
                  className={cn(
                    "inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold",
                    statusTone,
                  )}
                >
                  <StatusIcon status={item.status} />
                  {STATUS_LABELS[item.status]}
                </span>
                <Button
                  aria-label={`Remove ${item.file.name}`}
                  disabled={isProcessing}
                  onClick={() => onRemove(item.id)}
                  size="sm"
                  variant="danger"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  <span className="sr-only sm:not-sr-only">Remove</span>
                </Button>
              </div>
            </div>

            {item.kind === "svg" ? (
              <ConversionOptions
                isProcessing={isProcessing}
                item={item}
                nameError={nameError}
                onColorStrategyChange={onColorStrategyChange}
                onComponentNameChange={onComponentNameChange}
                onConvert={onConvert}
              />
            ) : (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-900">
                PNG stays raster and is available as a visual reference only.
                No SVG or React component will be generated.
              </p>
            )}
          </div>
        </div>

        {isProcessing && (
          <div
            aria-label="Conversion in progress"
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-blue-100"
            role="progressbar"
          >
            <div className="indeterminate-progress h-full w-1/3 rounded-full bg-blue-600 motion-reduce:w-full" />
          </div>
        )}

        {item.error && (
          <div
            role="alert"
            className="mt-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm leading-6 text-red-800"
          >
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <span>{item.error}</span>
          </div>
        )}

        {item.status === "completed" &&
          item.code &&
          item.outputFilename &&
          item.componentName && (
            <ConversionResult
              code={item.code}
              componentName={item.componentName}
              filename={item.outputFilename}
              previewUrl={item.previewUrl}
            />
          )}
      </div>
    </article>
  );
}
