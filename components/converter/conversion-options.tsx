"use client";

import { AlertTriangle, Palette, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getColorStrategyResult,
  isColorStrategy,
} from "@/lib/converter/color-strategy";
import { cn } from "@/lib/utils";
import type {
  ColorStrategy,
  ConverterFileItem,
} from "@/types/converter";

interface ConversionOptionsProps {
  item: ConverterFileItem;
  isProcessing: boolean;
  nameError?: string;
  onColorStrategyChange: (id: string, strategy: ColorStrategy) => void;
  onComponentNameChange: (id: string, value: string) => void;
  onConvert: (id: string) => void;
}

export function ConversionOptions({
  item,
  isProcessing,
  nameError,
  onColorStrategyChange,
  onComponentNameChange,
  onConvert,
}: ConversionOptionsProps) {
  const colorStrategy = item.colorStrategy ?? "auto";
  const colorResult = item.colorAnalysis
    ? getColorStrategyResult(item.colorAnalysis, colorStrategy)
    : undefined;
  const colorMessageId = `${item.id}-color-message`;
  const colorWarningId = `${item.id}-color-warning`;

  return (
    <div className="mt-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.48fr)_auto] sm:items-end">
        <label className="min-w-0">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            Component name
          </span>
          <input
            aria-describedby={
              nameError ? `${item.id}-name-error` : undefined
            }
            aria-invalid={Boolean(nameError)}
            className={cn(
              "min-h-11 w-full rounded-lg border bg-white px-3 font-mono text-sm text-slate-950 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-100 disabled:bg-slate-100",
              nameError ? "border-red-400" : "border-slate-300",
            )}
            disabled={isProcessing}
            onChange={(event) =>
              onComponentNameChange(item.id, event.target.value)
            }
            spellCheck={false}
            type="text"
            value={item.componentName ?? ""}
          />
          {nameError && (
            <span
              id={`${item.id}-name-error`}
              className="mt-1.5 block text-xs text-red-700"
            >
              {nameError}
            </span>
          )}
        </label>

        <label className="min-w-0">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">
            Color mode
          </span>
          <select
            aria-describedby={
              colorResult?.warning
                ? `${colorMessageId} ${colorWarningId}`
                : colorMessageId
            }
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-3 focus:ring-blue-100 disabled:bg-slate-100"
            disabled={isProcessing}
            onChange={(event) => {
              const strategy = event.target.value;

              if (isColorStrategy(strategy)) {
                onColorStrategyChange(item.id, strategy);
              }
            }}
            value={colorStrategy}
          >
            <option value="auto">Auto (default)</option>
            <option value="preserve">Preserve original colors</option>
            <option value="monochrome">Monochrome</option>
          </select>
        </label>

        <Button
          disabled={isProcessing || Boolean(nameError)}
          onClick={() => onConvert(item.id)}
          variant={item.status === "completed" ? "secondary" : "primary"}
        >
          {item.status === "failed" ? (
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Play aria-hidden="true" className="h-4 w-4" />
          )}
          {item.status === "failed"
            ? "Retry conversion"
            : item.status === "completed"
              ? "Convert again"
              : "Convert"}
        </Button>
      </div>

      <div
        aria-live="polite"
        className={cn(
          "mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-5",
          colorResult?.warning
            ? "border-amber-200 bg-amber-50 text-amber-900"
            : "border-blue-100 bg-blue-50/70 text-blue-900",
        )}
        role="status"
      >
        {colorResult?.warning ? (
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
          />
        ) : (
          <Palette
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
          />
        )}
        <div>
          <p id={colorMessageId}>
            {colorResult?.message ?? "Analyzing visible fills and strokes..."}
          </p>
          {colorResult?.warning && (
            <p id={colorWarningId} className="mt-1 font-semibold">
              {colorResult.warning}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
