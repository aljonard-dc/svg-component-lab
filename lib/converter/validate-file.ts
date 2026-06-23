import {
  MAX_PNG_FILE_SIZE,
  MAX_SVG_FILE_SIZE,
  PNG_MIME_TYPES,
  SVG_MIME_TYPES,
} from "@/lib/converter/constants";
import type { ConverterFileKind } from "@/types/converter";

export type FileValidationResult =
  | { valid: true; kind: ConverterFileKind }
  | { valid: false; code: string; message: string };

function getExtension(filename: string) {
  const extensionIndex = filename.lastIndexOf(".");
  return extensionIndex >= 0
    ? filename.slice(extensionIndex).toLowerCase()
    : "";
}

export function validateClientFile(file: File): FileValidationResult {
  const extension = getExtension(file.name);

  if (extension === ".svg") {
    if (!SVG_MIME_TYPES.has(file.type.toLowerCase())) {
      return {
        valid: false,
        code: "invalid-svg-type",
        message: "This file does not have a supported SVG media type.",
      };
    }

    if (file.size > MAX_SVG_FILE_SIZE) {
      return {
        valid: false,
        code: "svg-too-large",
        message: "The SVG file is larger than 5 MB.",
      };
    }

    return { valid: true, kind: "svg" };
  }

  if (extension === ".png") {
    if (!PNG_MIME_TYPES.has(file.type.toLowerCase())) {
      return {
        valid: false,
        code: "invalid-png-type",
        message: "This file does not have a supported PNG media type.",
      };
    }

    if (file.size > MAX_PNG_FILE_SIZE) {
      return {
        valid: false,
        code: "png-too-large",
        message: "The PNG file is larger than 10 MB.",
      };
    }

    return { valid: true, kind: "png" };
  }

  return {
    valid: false,
    code: "unsupported-file",
    message: "Only SVG and PNG files are supported.",
  };
}

export function getFileSignature(file: File) {
  return `${file.name.toLowerCase()}:${file.size}:${file.lastModified}`;
}
