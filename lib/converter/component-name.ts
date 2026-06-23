import { COMPONENT_NAME_PATTERN } from "@/lib/converter/constants";

const RESERVED_COMPONENT_NAMES = new Set([
  "Array",
  "Boolean",
  "Date",
  "Error",
  "Function",
  "Image",
  "Map",
  "Math",
  "Number",
  "Object",
  "Promise",
  "React",
  "RegExp",
  "Set",
  "String",
  "Symbol",
  "WeakMap",
  "WeakSet",
  "animate",
  "circle",
  "defs",
  "ellipse",
  "filter",
  "foreignObject",
  "g",
  "image",
  "line",
  "linearGradient",
  "marker",
  "mask",
  "path",
  "pattern",
  "polygon",
  "polyline",
  "radialGradient",
  "rect",
  "stop",
  "svg",
  "symbol",
  "text",
  "use",
]);

export function deriveComponentName(filename: string) {
  const basename = filename.replace(/\.[^.]+$/, "");
  const normalized = basename
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  const segments = normalized
    .split(/[^A-Za-z0-9]+/)
    .map((segment) => segment.trim())
    .filter(Boolean);

  let componentName = segments
    .map(
      (segment) =>
        segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase(),
    )
    .join("");

  if (!componentName) {
    componentName = "SvgIcon";
  }

  if (/^\d/.test(componentName)) {
    componentName = `Icon${componentName}`;
  }

  if (RESERVED_COMPONENT_NAMES.has(componentName)) {
    componentName = `${componentName}Icon`;
  }

  return componentName;
}

export function isValidComponentName(componentName: string) {
  return (
    COMPONENT_NAME_PATTERN.test(componentName) &&
    !RESERVED_COMPONENT_NAMES.has(componentName)
  );
}

export function getUniqueComponentName(
  preferredName: string,
  existingNames: Iterable<string>,
) {
  const usedNames = new Set(existingNames);

  if (!usedNames.has(preferredName)) {
    return preferredName;
  }

  let suffix = 2;

  while (usedNames.has(`${preferredName}${suffix}`)) {
    suffix += 1;
  }

  return `${preferredName}${suffix}`;
}
