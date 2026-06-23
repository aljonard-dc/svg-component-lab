"use client";

import { CloudUpload, FileCode2, ImageIcon } from "lucide-react";
import {
  useDropzone,
  type FileError,
  type FileRejection,
} from "react-dropzone";
import {
  DROPZONE_ACCEPT,
  MAX_QUEUE_FILES,
} from "@/lib/converter/constants";
import { validateClientFile } from "@/lib/converter/validate-file";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface FileDropzoneProps {
  disabled?: boolean;
  onFilesAccepted: (files: File[]) => void;
  onFilesRejected: (rejections: FileRejection[]) => void;
}

function hasFileValidationMetadata(value: unknown): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "size" in value &&
    typeof value.size === "number" &&
    "type" in value &&
    typeof value.type === "string"
  );
}

function fileValidator(file: File): FileError | null {
  // During drag-enter, react-dropzone may provide a DataTransferItem before
  // resolving it to a File. Full validation still runs after the actual drop.
  if (!hasFileValidationMetadata(file)) {
    return null;
  }

  const validation = validateClientFile(file);

  if (validation.valid) {
    return null;
  }

  return {
    code: validation.code,
    message: validation.message,
  };
}

export function FileDropzone({
  disabled,
  onFilesAccepted,
  onFilesRejected,
}: FileDropzoneProps) {
  const {
    getInputProps,
    getRootProps,
    isDragAccept,
    isDragReject,
    isDragActive,
    open,
  } = useDropzone({
    accept: DROPZONE_ACCEPT,
    disabled,
    maxFiles: MAX_QUEUE_FILES,
    multiple: true,
    noClick: true,
    onDropAccepted: onFilesAccepted,
    onDropRejected: onFilesRejected,
    validator: fileValidator,
  });

  return (
    <div
      {...getRootProps({
        "aria-label": "Upload SVG or PNG files",
        className: cn(
          "group relative isolate flex min-h-72 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center outline-none transition-colors focus-visible:border-blue-600 focus-visible:ring-4 focus-visible:ring-blue-100",
          isDragAccept && "border-blue-600 bg-blue-50",
          isDragReject && "border-red-500 bg-red-50",
          !isDragActive &&
            "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/40",
          disabled && "cursor-not-allowed opacity-60",
        ),
        role: "button",
      })}
    >
      <input
        {...getInputProps({
          "aria-describedby": "upload-description upload-limits",
        })}
      />

      <div className="absolute inset-y-0 left-0 hidden w-12 border-r border-slate-200 bg-white/80 sm:flex sm:flex-col sm:items-center sm:justify-between sm:py-5">
        <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-slate-400 [writing-mode:vertical-rl]">
          SVG → TSX
        </span>
        <div className="h-2 w-2 rounded-full bg-blue-600" />
      </div>

      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-200 bg-white text-blue-700 shadow-sm">
        <CloudUpload aria-hidden="true" className="h-7 w-7" strokeWidth={1.8} />
      </div>

      <h2 className="text-balance text-xl font-semibold tracking-tight text-slate-950">
        {isDragActive
          ? isDragReject
            ? "These files cannot be added"
            : "Drop files to add them"
          : "Choose an SVG or drag and drop it here"}
      </h2>
      <p
        id="upload-description"
        className="mt-2 max-w-lg text-sm leading-6 text-slate-600"
      >
        Convert SVG files into typed React components. PNG files remain
        preview-only and are never presented as vector output.
      </p>

      <Button
        className="mt-6"
        disabled={disabled}
        onClick={(event) => {
          event.stopPropagation();
          open();
        }}
        variant="primary"
      >
        Browse files
      </Button>

      <div
        id="upload-limits"
        className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[11px] font-medium uppercase tracking-wider text-slate-500"
      >
        <span className="inline-flex items-center gap-1.5">
          <FileCode2 aria-hidden="true" className="h-3.5 w-3.5" />
          SVG up to 5 MB
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ImageIcon aria-hidden="true" className="h-3.5 w-3.5" />
          PNG up to 10 MB
        </span>
        <span>20 files max</span>
      </div>
    </div>
  );
}
