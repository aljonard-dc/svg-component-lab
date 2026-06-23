"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Layers3, Play, X } from "lucide-react";
import type { FileRejection } from "react-dropzone";
import { FileDropzone } from "@/components/converter/file-dropzone";
import { FileList } from "@/components/converter/file-list";
import { Button } from "@/components/ui/button";
import {
  deriveComponentName,
  getUniqueComponentName,
  isValidComponentName,
} from "@/lib/converter/component-name";
import {
  analyzeSvgColors,
  isColorStrategy,
} from "@/lib/converter/color-strategy";
import {
  CONVERSION_CONCURRENCY,
  MAX_QUEUE_FILES,
} from "@/lib/converter/constants";
import {
  getFileSignature,
  validateClientFile,
} from "@/lib/converter/validate-file";
import type {
  ColorStrategy,
  ColorStrategyResult,
  ConverterFileItem,
  ConverterFileStatus,
  ConvertSvgResponse,
  SvgColorAnalysis,
} from "@/types/converter";

type QueueAction =
  | { type: "add"; items: ConverterFileItem[] }
  | { type: "remove"; id: string }
  | {
      type: "rename";
      id: string;
      componentName: string;
    }
  | {
      type: "color-strategy";
      id: string;
      colorStrategy: ColorStrategy;
    }
  | {
      type: "color-analysis";
      id: string;
      colorAnalysis: SvgColorAnalysis;
    }
  | {
      type: "status";
      id: string;
      status: ConverterFileStatus;
      error?: string;
    }
  | {
      type: "complete";
      id: string;
      code: string;
      componentName: string;
      outputFilename: string;
      previewUrl: string;
      colorResult: ColorStrategyResult;
    }
  | {
      type: "dimensions";
      id: string;
      width: number;
      height: number;
    };

function queueReducer(
  items: ConverterFileItem[],
  action: QueueAction,
): ConverterFileItem[] {
  switch (action.type) {
    case "add":
      return [...items, ...action.items];
    case "remove":
      return items.filter((item) => item.id !== action.id);
    case "rename":
      return items.map((item) =>
        item.id === action.id
          ? {
              ...item,
              componentName: action.componentName,
              status: item.status === "completed" ? "ready" : item.status,
              code: undefined,
              outputFilename: undefined,
              previewUrl: undefined,
              error: undefined,
            }
          : item,
      );
    case "color-strategy":
      return items.map((item) =>
        item.id === action.id
          ? {
              ...item,
              colorStrategy: action.colorStrategy,
              status:
                item.status === "completed" || item.status === "failed"
                  ? "ready"
                  : item.status,
              code: undefined,
              outputFilename: undefined,
              previewUrl: undefined,
              error: undefined,
            }
          : item,
      );
    case "color-analysis":
      return items.map((item) =>
        item.id === action.id
          ? {
              ...item,
              colorAnalysis: action.colorAnalysis,
            }
          : item,
      );
    case "status":
      return items.map((item) =>
        item.id === action.id
          ? {
              ...item,
              status: action.status,
              error: action.error,
            }
          : item,
      );
    case "complete":
      return items.map((item) =>
        item.id === action.id
          ? {
              ...item,
              status: "completed",
              code: action.code,
              componentName: action.componentName,
              outputFilename: action.outputFilename,
              previewUrl: action.previewUrl,
              colorStrategy: action.colorResult.requested,
              colorAnalysis: action.colorResult.analysis,
              error: undefined,
            }
          : item,
      );
    case "dimensions":
      return items.map((item) =>
        item.id === action.id
          ? {
              ...item,
              dimensions: {
                width: action.width,
                height: action.height,
              },
            }
          : item,
      );
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function isSvgColorAnalysis(value: unknown): value is SvgColorAnalysis {
  return (
    isRecord(value) &&
    typeof value.colorCount === "number" &&
    Array.isArray(value.colors) &&
    value.colors.every((color) => typeof color === "string") &&
    typeof value.hasComplexPaint === "boolean" &&
    typeof value.hasGradients === "boolean" &&
    typeof value.hasPatterns === "boolean" &&
    typeof value.hasPaintReferences === "boolean" &&
    typeof value.hasEmbeddedStyles === "boolean" &&
    typeof value.hasUnsupportedPaint === "boolean" &&
    typeof value.usesCurrentColor === "boolean" &&
    typeof value.usesDefaultFill === "boolean"
  );
}

function isColorStrategyResult(value: unknown): value is ColorStrategyResult {
  return (
    isRecord(value) &&
    typeof value.requested === "string" &&
    isColorStrategy(value.requested) &&
    ["preserve", "current-color"].includes(String(value.applied)) &&
    isSvgColorAnalysis(value.analysis) &&
    typeof value.message === "string" &&
    (value.warning === undefined || typeof value.warning === "string")
  );
}

function isConvertSvgResponse(value: unknown): value is ConvertSvgResponse {
  if (!isRecord(value)) {
    return false;
  }

  if (value.success === true) {
    const data = value.data;

    return (
      isRecord(data) &&
      typeof data.code === "string" &&
      typeof data.filename === "string" &&
      typeof data.componentName === "string" &&
      typeof data.previewSvg === "string" &&
      isColorStrategyResult(data.colorResult)
    );
  }

  const error = value.error;

  return (
    value.success === false &&
    isRecord(error) &&
    typeof error.message === "string"
  );
}

function createId() {
  return crypto.randomUUID();
}

export function ConverterWorkspace() {
  const [items, dispatch] = useReducer(queueReducer, []);
  const [notices, setNotices] = useState<string[]>([]);
  const itemsRef = useRef<ConverterFileItem[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(
    () => () => {
      for (const item of itemsRef.current) {
        if (item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    },
    [],
  );

  const processingCount = items.filter(
    (item) => item.status === "validating" || item.status === "converting",
  ).length;
  const completedCount = items.filter(
    (item) => item.status === "completed",
  ).length;
  const convertibleCount = items.filter(
    (item) =>
      item.kind === "svg" &&
      item.status !== "validating" &&
      item.status !== "converting",
  ).length;

  function addNotice(message: string) {
    setNotices((current) =>
      current.includes(message) ? current : [...current, message],
    );
  }

  function handleRejectedFiles(rejections: FileRejection[]) {
    for (const rejection of rejections) {
      const errorCode = rejection.errors[0]?.code;
      const message =
        errorCode === "file-invalid-type"
          ? "Only SVG and PNG files are supported."
          : errorCode === "too-many-files"
            ? `A maximum of ${MAX_QUEUE_FILES} files can be added at once.`
            : rejection.errors[0]?.message ??
              "Only SVG and PNG files are supported.";

      addNotice(`${rejection.file.name}: ${message}`);
    }
  }

  function handleAcceptedFiles(files: File[]) {
    const currentItems = itemsRef.current;
    const existingSignatures = new Set(
      currentItems.map((item) => getFileSignature(item.file)),
    );
    const existingNames = new Set(
      currentItems.flatMap((item) =>
        item.componentName ? [item.componentName] : [],
      ),
    );
    const availableSlots = Math.max(MAX_QUEUE_FILES - currentItems.length, 0);
    const pendingItems: ConverterFileItem[] = [];

    for (const file of files.slice(0, availableSlots)) {
      const validation = validateClientFile(file);
      const signature = getFileSignature(file);

      if (!validation.valid) {
        addNotice(`${file.name}: ${validation.message}`);
        continue;
      }

      if (existingSignatures.has(signature)) {
        addNotice(`${file.name}: This file is already in the workspace.`);
        continue;
      }

      existingSignatures.add(signature);

      if (validation.kind === "svg") {
        const componentName = getUniqueComponentName(
          deriveComponentName(file.name),
          existingNames,
        );
        existingNames.add(componentName);
        pendingItems.push({
          id: createId(),
          file,
          kind: "svg",
          status: "ready",
          componentName,
          colorStrategy: "auto",
        });
      } else {
        const id = createId();
        const previewUrl = URL.createObjectURL(file);
        const image = new window.Image();

        image.onload = () => {
          dispatch({
            type: "dimensions",
            id,
            width: image.naturalWidth,
            height: image.naturalHeight,
          });
        };
        image.src = previewUrl;

        pendingItems.push({
          id,
          file,
          kind: "png",
          status: "preview-only",
          previewUrl,
        });
      }
    }

    if (files.length > availableSlots) {
      addNotice(
        `The workspace holds up to ${MAX_QUEUE_FILES} files. Extra files were not added.`,
      );
    }

    if (pendingItems.length > 0) {
      dispatch({ type: "add", items: pendingItems });

      for (const item of pendingItems) {
        if (item.kind !== "svg") {
          continue;
        }

        void item.file
          .text()
          .then((source) => {
            dispatch({
              type: "color-analysis",
              id: item.id,
              colorAnalysis: analyzeSvgColors(source),
            });
          })
          .catch(() => {
            addNotice(
              `${item.file.name}: Color analysis will run during conversion.`,
            );
          });
      }
    }
  }

  function getNameError(item: ConverterFileItem) {
    if (item.kind !== "svg") {
      return undefined;
    }

    const componentName = item.componentName?.trim() ?? "";

    if (!isValidComponentName(componentName)) {
      return "Use PascalCase starting with a letter, with no spaces or symbols.";
    }

    const duplicate = items.some(
      (candidate) =>
        candidate.id !== item.id &&
        candidate.kind === "svg" &&
        candidate.componentName === componentName,
    );

    return duplicate ? "Use a unique component name." : undefined;
  }

  function handleComponentNameChange(id: string, componentName: string) {
    const item = itemsRef.current.find((candidate) => candidate.id === id);

    if (item?.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }

    dispatch({ type: "rename", id, componentName });
  }

  function handleColorStrategyChange(
    id: string,
    colorStrategy: ColorStrategy,
  ) {
    const item = itemsRef.current.find((candidate) => candidate.id === id);

    if (item?.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }

    dispatch({ type: "color-strategy", id, colorStrategy });
  }

  function handleRemove(id: string) {
    const item = itemsRef.current.find((candidate) => candidate.id === id);

    if (item?.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }

    dispatch({ type: "remove", id });
  }

  async function convertItem(item: ConverterFileItem) {
    if (
      item.kind !== "svg" ||
      item.status === "validating" ||
      item.status === "converting"
    ) {
      return;
    }

    const nameError = getNameError(item);

    if (nameError) {
      addNotice(`${item.file.name}: ${nameError}`);
      return;
    }

    dispatch({ type: "status", id: item.id, status: "validating" });
    await Promise.resolve();
    dispatch({ type: "status", id: item.id, status: "converting" });

    try {
      const formData = new FormData();
      formData.append("file", item.file);
      formData.append("componentName", item.componentName ?? "");
      formData.append("colorStrategy", item.colorStrategy ?? "auto");

      const response = await fetch("/api/convert", {
        method: "POST",
        body: formData,
      });
      const payload: unknown = await response.json();

      if (!isConvertSvgResponse(payload)) {
        throw new Error("The conversion service returned an invalid response.");
      }

      if (!payload.success) {
        throw new Error(payload.error.message);
      }

      const previousPreview = itemsRef.current.find(
        (candidate) => candidate.id === item.id,
      )?.previewUrl;

      if (previousPreview) {
        URL.revokeObjectURL(previousPreview);
      }

      const previewUrl = URL.createObjectURL(
        new Blob([payload.data.previewSvg], { type: "image/svg+xml" }),
      );

      dispatch({
        type: "complete",
        id: item.id,
        code: payload.data.code,
        componentName: payload.data.componentName,
        outputFilename: payload.data.filename,
        previewUrl,
        colorResult: payload.data.colorResult,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "The SVG could not be converted.";

      dispatch({
        type: "status",
        id: item.id,
        status: "failed",
        error: message,
      });
    }
  }

  function handleConvert(id: string) {
    const item = itemsRef.current.find((candidate) => candidate.id === id);

    if (item) {
      void convertItem(item);
    }
  }

  async function handleConvertAll() {
    const candidates = itemsRef.current.filter(
      (item) =>
        item.kind === "svg" &&
        item.status !== "validating" &&
        item.status !== "converting" &&
        !getNameError(item),
    );
    let nextIndex = 0;

    async function worker() {
      while (nextIndex < candidates.length) {
        const candidate = candidates[nextIndex];
        nextIndex += 1;
        await convertItem(candidate);
      }
    }

    await Promise.all(
      Array.from(
        {
          length: Math.min(CONVERSION_CONCURRENCY, candidates.length),
        },
        () => worker(),
      ),
    );
  }

  return (
    <section
      aria-label="SVG converter workspace"
      className="rounded-[1.75rem] border border-slate-200 bg-white p-3 shadow-[0_24px_70px_rgba(30,41,59,0.10)] sm:p-5 lg:p-7"
    >
      <FileDropzone
        disabled={items.length >= MAX_QUEUE_FILES}
        onFilesAccepted={handleAcceptedFiles}
        onFilesRejected={handleRejectedFiles}
      />

      {notices.length > 0 && (
        <div
          aria-label="Upload notices"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            />
            <div className="min-w-0 flex-1">
              <ul className="space-y-1 text-sm leading-6 text-amber-900">
                {notices.map((notice) => (
                  <li key={notice}>{notice}</li>
                ))}
              </ul>
            </div>
            <Button
              aria-label="Dismiss upload notices"
              onClick={() => setNotices([])}
              size="sm"
              variant="quiet"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="my-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Layers3 aria-hidden="true" className="h-4 w-4 text-blue-700" />
            <h2 className="text-base font-semibold text-slate-950">
              Conversion queue
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {items.length === 0
              ? "Files stay in this browser session only."
              : `${items.length} file${items.length === 1 ? "" : "s"} · ${completedCount} completed${processingCount ? ` · ${processingCount} processing` : ""}`}
          </p>
        </div>
        <Button
          disabled={convertibleCount === 0 || processingCount > 0}
          onClick={() => void handleConvertAll()}
          variant="primary"
        >
          {processingCount > 0 ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
              />
              Converting
            </>
          ) : (
            <>
              <Play aria-hidden="true" className="h-4 w-4" />
              Convert all SVGs
            </>
          )}
        </Button>
      </div>

      <FileList
        getNameError={getNameError}
        items={items}
        onColorStrategyChange={handleColorStrategyChange}
        onComponentNameChange={handleComponentNameChange}
        onConvert={handleConvert}
        onRemove={handleRemove}
      />

      <div className="sr-only" aria-live="polite">
        {processingCount > 0
          ? `${processingCount} SVG file${processingCount === 1 ? " is" : "s are"} processing.`
          : completedCount > 0
            ? `${completedCount} SVG conversion${completedCount === 1 ? "" : "s"} completed.`
            : "No active conversions."}
      </div>

      {completedCount > 0 && processingCount === 0 && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
          Completed components remain available until you remove the file or
          close this page.
        </div>
      )}
    </section>
  );
}
