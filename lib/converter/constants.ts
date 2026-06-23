export const MAX_SVG_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_PNG_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_QUEUE_FILES = 20;
export const CONVERSION_CONCURRENCY = 3;

export const COMPONENT_NAME_PATTERN = /^[A-Z][A-Za-z0-9]*$/;

export const SVG_MIME_TYPES = new Set([
  "",
  "image/svg+xml",
  "text/xml",
  "application/xml",
  "application/octet-stream",
]);

export const PNG_MIME_TYPES = new Set(["", "image/png"]);

export const DROPZONE_ACCEPT = {
  "image/svg+xml": [".svg"],
  "image/png": [".png"],
  "text/xml": [".svg"],
  "application/xml": [".svg"],
};
