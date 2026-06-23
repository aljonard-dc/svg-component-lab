import colorNames from "color-name";
import type {
  ColorStrategy,
  ColorStrategyResult,
  SvgColorAnalysis,
} from "@/types/converter";

interface RgbaColor {
  red: number;
  green: number;
  blue: number;
  alpha: number;
}

type ParsedPaint =
  | { kind: "solid"; color: RgbaColor }
  | { kind: "current-color" }
  | { kind: "none" }
  | { kind: "complex" };

interface SvgTagToken {
  start: number;
  end: number;
  raw: string;
  name: string;
  closing: boolean;
  selfClosing: boolean;
}

interface PaintContext {
  fill: string;
  stroke: string;
  color: string;
  fillOpacity: number;
  strokeOpacity: number;
  strokeWidth: number;
  opacity: number;
  fillExplicit: boolean;
  strokeExplicit: boolean;
  displayHidden: boolean;
  visibility: string;
  excluded: boolean;
}

const GRAPHIC_TAGS = new Set([
  "circle",
  "ellipse",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
  "text",
  "textpath",
  "tspan",
  "use",
]);

const FILL_TAGS = new Set([
  "circle",
  "ellipse",
  "path",
  "polygon",
  "polyline",
  "rect",
  "text",
  "textpath",
  "tspan",
  "use",
]);

const EXCLUDED_PALETTE_TAGS = new Set([
  "clippath",
  "defs",
  "lineargradient",
  "marker",
  "mask",
  "meshgradient",
  "pattern",
  "radialgradient",
  "symbol",
]);

const ROOT_CONTEXT: PaintContext = {
  fill: "black",
  stroke: "none",
  color: "black",
  fillOpacity: 1,
  strokeOpacity: 1,
  strokeWidth: 1,
  opacity: 1,
  fillExplicit: false,
  strokeExplicit: false,
  displayHidden: false,
  visibility: "visible",
  excluded: false,
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function parseAlpha(value: string | undefined) {
  if (value === undefined) {
    return 1;
  }

  const trimmed = value.trim();
  const parsed = trimmed.endsWith("%")
    ? Number.parseFloat(trimmed) / 100
    : Number.parseFloat(trimmed);

  return Number.isFinite(parsed) ? clamp(parsed, 0, 1) : null;
}

function parseRgbChannel(value: string) {
  const trimmed = value.trim();
  const parsed = trimmed.endsWith("%")
    ? (Number.parseFloat(trimmed) / 100) * 255
    : Number.parseFloat(trimmed);

  return Number.isFinite(parsed) ? clamp(Math.round(parsed), 0, 255) : null;
}

function parseHue(value: string) {
  const trimmed = value.trim().toLowerCase();
  const parsed = Number.parseFloat(trimmed);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  if (trimmed.endsWith("turn")) {
    return parsed * 360;
  }

  if (trimmed.endsWith("rad")) {
    return (parsed * 180) / Math.PI;
  }

  if (trimmed.endsWith("grad")) {
    return parsed * 0.9;
  }

  return parsed;
}

function parsePercentage(value: string) {
  const trimmed = value.trim();

  if (!trimmed.endsWith("%")) {
    return null;
  }

  const parsed = Number.parseFloat(trimmed);
  return Number.isFinite(parsed) ? clamp(parsed / 100, 0, 1) : null;
}

function hslToRgb(hue: number, saturation: number, lightness: number) {
  const normalizedHue = ((hue % 360) + 360) % 360;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const hueSegment = normalizedHue / 60;
  const secondary = chroma * (1 - Math.abs((hueSegment % 2) - 1));
  let red = 0;
  let green = 0;
  let blue = 0;

  if (hueSegment < 1) {
    red = chroma;
    green = secondary;
  } else if (hueSegment < 2) {
    red = secondary;
    green = chroma;
  } else if (hueSegment < 3) {
    green = chroma;
    blue = secondary;
  } else if (hueSegment < 4) {
    green = secondary;
    blue = chroma;
  } else if (hueSegment < 5) {
    red = secondary;
    blue = chroma;
  } else {
    red = chroma;
    blue = secondary;
  }

  const offset = lightness - chroma / 2;

  return {
    red: Math.round((red + offset) * 255),
    green: Math.round((green + offset) * 255),
    blue: Math.round((blue + offset) * 255),
  };
}

function splitFunctionalColor(value: string) {
  if (value.includes(",")) {
    const parts = value.split(",").map((part) => part.trim());

    return {
      channels: parts.slice(0, 3),
      alpha: parts[3],
    };
  }

  const [channelSource, alpha] = value.split("/").map((part) => part.trim());

  return {
    channels: channelSource.split(/\s+/).filter(Boolean),
    alpha,
  };
}

function parseHexColor(value: string): RgbaColor | null {
  const hex = value.slice(1);

  if (![3, 4, 6, 8].includes(hex.length) || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }

  const expanded =
    hex.length <= 4
      ? hex
          .split("")
          .map((character) => character.repeat(2))
          .join("")
      : hex;
  const hasAlpha = expanded.length === 8;

  return {
    red: Number.parseInt(expanded.slice(0, 2), 16),
    green: Number.parseInt(expanded.slice(2, 4), 16),
    blue: Number.parseInt(expanded.slice(4, 6), 16),
    alpha: hasAlpha
      ? Number.parseInt(expanded.slice(6, 8), 16) / 255
      : 1,
  };
}

function parseRgbColor(value: string): RgbaColor | null {
  const match = value.match(/^rgba?\(([\s\S]*)\)$/i);

  if (!match) {
    return null;
  }

  const { channels, alpha: alphaSource } = splitFunctionalColor(match[1]);

  if (channels.length !== 3) {
    return null;
  }

  const red = parseRgbChannel(channels[0]);
  const green = parseRgbChannel(channels[1]);
  const blue = parseRgbChannel(channels[2]);
  const alpha = parseAlpha(alphaSource);

  if (red === null || green === null || blue === null || alpha === null) {
    return null;
  }

  return { red, green, blue, alpha };
}

function parseHslColor(value: string): RgbaColor | null {
  const match = value.match(/^hsla?\(([\s\S]*)\)$/i);

  if (!match) {
    return null;
  }

  const { channels, alpha: alphaSource } = splitFunctionalColor(match[1]);

  if (channels.length !== 3) {
    return null;
  }

  const hue = parseHue(channels[0]);
  const saturation = parsePercentage(channels[1]);
  const lightness = parsePercentage(channels[2]);
  const alpha = parseAlpha(alphaSource);

  if (
    hue === null ||
    saturation === null ||
    lightness === null ||
    alpha === null
  ) {
    return null;
  }

  return {
    ...hslToRgb(hue, saturation, lightness),
    alpha,
  };
}

function parsePaint(value: string): ParsedPaint {
  const normalized = value
    .replace(/\s*!important\s*$/i, "")
    .trim()
    .toLowerCase();

  if (
    normalized === "none" ||
    normalized === "transparent" ||
    normalized === ""
  ) {
    return { kind: "none" };
  }

  if (normalized === "currentcolor") {
    return { kind: "current-color" };
  }

  if (
    normalized.startsWith("url(") ||
    normalized.startsWith("var(") ||
    normalized.startsWith("context-")
  ) {
    return { kind: "complex" };
  }

  const color =
    (normalized.startsWith("#") && parseHexColor(normalized)) ||
    parseRgbColor(normalized) ||
    parseHslColor(normalized);

  if (color) {
    return { kind: "solid", color };
  }

  const namedColor = colorNames[normalized];

  if (namedColor) {
    return {
      kind: "solid",
      color: {
        red: namedColor[0],
        green: namedColor[1],
        blue: namedColor[2],
        alpha: 1,
      },
    };
  }

  return { kind: "complex" };
}

function toHexChannel(value: number) {
  return clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0");
}

function canonicalizeColor(color: RgbaColor) {
  return `#${toHexChannel(color.red)}${toHexChannel(color.green)}${toHexChannel(color.blue)}`;
}

function parseOpacity(value: string | undefined, fallback: number) {
  if (!value || ["inherit", "unset", "revert"].includes(value.trim())) {
    return fallback;
  }

  if (value.trim() === "initial") {
    return 1;
  }

  return parseAlpha(value) ?? fallback;
}

function parseStrokeWidth(value: string | undefined, fallback: number) {
  if (!value || ["inherit", "unset", "revert"].includes(value.trim())) {
    return fallback;
  }

  if (value.trim() === "initial") {
    return 1;
  }

  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : fallback;
}

function scanSvgTags(source: string) {
  const tokens: SvgTagToken[] = [];
  let cursor = 0;

  while (cursor < source.length) {
    const start = source.indexOf("<", cursor);

    if (start === -1) {
      break;
    }

    if (source.startsWith("<!--", start)) {
      const commentEnd = source.indexOf("-->", start + 4);
      cursor = commentEnd === -1 ? source.length : commentEnd + 3;
      continue;
    }

    if (source.startsWith("<![CDATA[", start)) {
      const cdataEnd = source.indexOf("]]>", start + 9);
      cursor = cdataEnd === -1 ? source.length : cdataEnd + 3;
      continue;
    }

    let end = start + 1;
    let quote = "";

    for (; end < source.length; end += 1) {
      const character = source[end];

      if (quote) {
        if (character === quote) {
          quote = "";
        }
      } else if (character === '"' || character === "'") {
        quote = character;
      } else if (character === ">") {
        break;
      }
    }

    if (end >= source.length) {
      break;
    }

    const raw = source.slice(start, end + 1);
    const nameMatch = raw.match(/^<\s*\/?\s*([A-Za-z][\w:.-]*)/);

    if (nameMatch) {
      tokens.push({
        start,
        end: end + 1,
        raw,
        name: nameMatch[1].toLowerCase(),
        closing: /^<\s*\//.test(raw),
        selfClosing: /\/\s*>$/.test(raw),
      });
    }

    cursor = end + 1;
  }

  return tokens;
}

function getAttributes(rawTag: string) {
  const attributes = new Map<string, string>();
  const attributePattern =
    /([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

  for (const match of rawTag.matchAll(attributePattern)) {
    attributes.set(
      match[1].toLowerCase(),
      match[2] ?? match[3] ?? match[4] ?? "",
    );
  }

  return attributes;
}

function getStyleDeclarations(style: string | undefined) {
  const declarations = new Map<string, string>();

  if (!style) {
    return declarations;
  }

  for (const declaration of style.split(";")) {
    const colonIndex = declaration.indexOf(":");

    if (colonIndex === -1) {
      continue;
    }

    const property = declaration.slice(0, colonIndex).trim().toLowerCase();
    const value = declaration.slice(colonIndex + 1).trim();

    if (property && value) {
      declarations.set(property, value);
    }
  }

  return declarations;
}

function getProperty(
  attributes: Map<string, string>,
  styles: Map<string, string>,
  property: string,
) {
  return styles.get(property) ?? attributes.get(property);
}

function resolvePaint(
  value: string | undefined,
  inheritedValue: string,
  initialValue: string,
) {
  const normalized = value?.trim().toLowerCase();

  if (!normalized || ["inherit", "unset", "revert"].includes(normalized)) {
    return inheritedValue;
  }

  return normalized === "initial" ? initialValue : value?.trim() || initialValue;
}

function createContext(
  parent: PaintContext,
  token: SvgTagToken,
): PaintContext {
  const attributes = getAttributes(token.raw);
  const styles = getStyleDeclarations(attributes.get("style"));
  const fillValue = getProperty(attributes, styles, "fill");
  const strokeValue = getProperty(attributes, styles, "stroke");
  const colorValue = getProperty(attributes, styles, "color");
  const display = getProperty(attributes, styles, "display")?.toLowerCase();
  const visibilityValue = getProperty(
    attributes,
    styles,
    "visibility",
  )?.toLowerCase();
  const visibility =
    visibilityValue && !["inherit", "unset", "revert"].includes(visibilityValue)
      ? visibilityValue === "initial"
        ? "visible"
        : visibilityValue
      : parent.visibility;

  return {
    fill: resolvePaint(fillValue, parent.fill, "black"),
    stroke: resolvePaint(strokeValue, parent.stroke, "none"),
    color: resolvePaint(colorValue, parent.color, "black"),
    fillOpacity: parseOpacity(
      getProperty(attributes, styles, "fill-opacity"),
      parent.fillOpacity,
    ),
    strokeOpacity: parseOpacity(
      getProperty(attributes, styles, "stroke-opacity"),
      parent.strokeOpacity,
    ),
    strokeWidth: parseStrokeWidth(
      getProperty(attributes, styles, "stroke-width"),
      parent.strokeWidth,
    ),
    opacity:
      parent.opacity *
      parseOpacity(getProperty(attributes, styles, "opacity"), 1),
    fillExplicit:
      fillValue !== undefined &&
      !["inherit", "unset", "revert"].includes(fillValue.trim().toLowerCase())
        ? true
        : parent.fillExplicit,
    strokeExplicit:
      strokeValue !== undefined &&
      !["inherit", "unset", "revert"].includes(strokeValue.trim().toLowerCase())
        ? true
        : parent.strokeExplicit,
    displayHidden: parent.displayHidden || display === "none",
    visibility,
    excluded: parent.excluded || EXCLUDED_PALETTE_TAGS.has(token.name),
  };
}

function resolveVisibleColor(
  paint: string,
  currentColor: string,
  opacity: number,
) {
  const parsedPaint = parsePaint(paint);

  if (parsedPaint.kind === "none") {
    return { color: null, complex: false, usesCurrentColor: false };
  }

  if (parsedPaint.kind === "complex") {
    return { color: null, complex: true, usesCurrentColor: false };
  }

  if (parsedPaint.kind === "current-color") {
    const parsedCurrentColor = parsePaint(currentColor);

    if (
      parsedCurrentColor.kind !== "solid" ||
      parsedCurrentColor.color.alpha * opacity <= 0
    ) {
      return {
        color: null,
        complex: parsedCurrentColor.kind === "complex",
        usesCurrentColor: true,
      };
    }

    return {
      color: canonicalizeColor(parsedCurrentColor.color),
      complex: false,
      usesCurrentColor: true,
    };
  }

  if (parsedPaint.color.alpha * opacity <= 0) {
    return { color: null, complex: false, usesCurrentColor: false };
  }

  return {
    color: canonicalizeColor(parsedPaint.color),
    complex: false,
    usesCurrentColor: false,
  };
}

export function analyzeSvgColors(source: string): SvgColorAnalysis {
  const colors = new Set<string>();
  const tokens = scanSvgTags(source);
  const stack: Array<{ name: string; context: PaintContext }> = [];
  let hasUnsupportedPaint = false;
  let usesCurrentColor = false;
  let usesDefaultFill = false;

  for (const token of tokens) {
    if (token.closing) {
      const matchingIndex = stack.findLastIndex(
        (entry) => entry.name === token.name,
      );

      if (matchingIndex >= 0) {
        stack.length = matchingIndex;
      }

      continue;
    }

    const parent = stack.at(-1)?.context ?? ROOT_CONTEXT;
    const context = createContext(parent, token);
    const isVisible =
      !context.excluded &&
      !context.displayHidden &&
      !["hidden", "collapse"].includes(context.visibility) &&
      context.opacity > 0;

    if (isVisible && GRAPHIC_TAGS.has(token.name)) {
      if (FILL_TAGS.has(token.name)) {
        const fill = resolveVisibleColor(
          context.fill,
          context.color,
          context.opacity * context.fillOpacity,
        );

        if (fill.color) {
          colors.add(fill.color);
          usesDefaultFill ||= !context.fillExplicit;
        }

        hasUnsupportedPaint ||= fill.complex;
        usesCurrentColor ||= fill.usesCurrentColor;
      }

      if (context.strokeWidth > 0) {
        const stroke = resolveVisibleColor(
          context.stroke,
          context.color,
          context.opacity * context.strokeOpacity,
        );

        if (stroke.color) {
          colors.add(stroke.color);
        }

        hasUnsupportedPaint ||= stroke.complex;
        usesCurrentColor ||= stroke.usesCurrentColor;
      }
    }

    if (!token.selfClosing) {
      stack.push({ name: token.name, context });
    }
  }

  const hasGradients = /<(?:linearGradient|radialGradient|meshGradient)\b/i.test(
    source,
  );
  const hasPatterns = /<pattern\b/i.test(source);
  const hasEmbeddedStyles = /<style\b/i.test(source);
  const hasPaintReferences =
    /\b(?:fill|stroke)\s*=\s*(?:"[^"]*url\s*\(|'[^']*url\s*\(|[^\s>]*url\s*\()|\bstyle\s*=\s*(?:"[^"]*(?:fill|stroke)\s*:[^"]*url\s*\(|'[^']*(?:fill|stroke)\s*:[^']*url\s*\()/i.test(
      source,
    );
  const hasComplexPaint =
    hasGradients ||
    hasPatterns ||
    hasPaintReferences ||
    hasEmbeddedStyles ||
    hasUnsupportedPaint;

  return {
    colorCount: colors.size,
    colors: [...colors],
    hasComplexPaint,
    hasGradients,
    hasPatterns,
    hasPaintReferences,
    hasEmbeddedStyles,
    hasUnsupportedPaint,
    usesCurrentColor,
    usesDefaultFill,
  };
}

function formatColorCount(colorCount: number) {
  return `${colorCount} color${colorCount === 1 ? "" : "s"} detected`;
}

export function getColorStrategyResult(
  analysis: SvgColorAnalysis,
  requested: ColorStrategy,
): ColorStrategyResult {
  const countLabel = formatColorCount(analysis.colorCount);

  if (requested === "preserve") {
    return {
      requested,
      applied: "preserve",
      analysis,
      message:
        analysis.colorCount > 0
          ? `${countLabel}. Original colors will be preserved.`
          : "No visible solid colors detected. Original paint values will be preserved.",
    };
  }

  if (requested === "monochrome") {
    if (analysis.hasComplexPaint) {
      return {
        requested,
        applied: "preserve",
        analysis,
        message:
          "Complex paint detected. Original colors will be preserved.",
        warning:
          "Monochrome conversion is not supported for SVGs with gradients, patterns, paint references, embedded styles, or unsupported paint values.",
      };
    }

    if (analysis.colorCount === 0) {
      return {
        requested,
        applied: "preserve",
        analysis,
        message:
          "No eligible visible solid colors were found. Original paint values will be preserved.",
      };
    }

    return {
      requested,
      applied: "current-color",
      analysis,
      message: `${countLabel}. Eligible fills and strokes will use currentColor.`,
      warning: "Monochrome removes the original color palette.",
    };
  }

  if (analysis.hasComplexPaint) {
    return {
      requested,
      applied: "preserve",
      analysis,
      message:
        "This SVG uses gradients or complex paint. Original colors will be preserved.",
    };
  }

  if (analysis.colorCount === 1) {
    return {
      requested,
      applied: "current-color",
      analysis,
      message: "1 color detected. It will use currentColor.",
    };
  }

  if (analysis.colorCount >= 2) {
    return {
      requested,
      applied: "preserve",
      analysis,
      message: `This SVG contains ${analysis.colorCount} colors. Original colors will be preserved.`,
    };
  }

  return {
    requested,
    applied: "preserve",
    analysis,
    message:
      "No visible solid colors detected. Original paint values will be preserved.",
  };
}

function replacePaintValue(
  value: string,
  replaceAll: boolean,
  targetColor: string | undefined,
) {
  const important = value.match(/\s*!important\s*$/i)?.[0] ?? "";
  const parsed = parsePaint(value);

  if (parsed.kind !== "solid" || parsed.color.alpha <= 0) {
    return { value, alpha: 1, replaced: false };
  }

  if (!replaceAll && canonicalizeColor(parsed.color) !== targetColor) {
    return { value, alpha: 1, replaced: false };
  }

  return {
    value: `currentColor${important}`,
    alpha: parsed.color.alpha,
    replaced: true,
  };
}

function formatOpacity(value: number) {
  return clamp(value, 0, 1)
    .toFixed(4)
    .replace(/0+$/, "")
    .replace(/\.$/, "");
}

function setPresentationOpacity(
  rawTag: string,
  property: "fill" | "stroke",
  multiplier: number,
) {
  if (multiplier >= 0.999) {
    return rawTag;
  }

  const opacityProperty = `${property}-opacity`;
  const opacityPattern = new RegExp(
    `(\\s${opacityProperty}\\s*=\\s*)(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i",
  );
  const match = rawTag.match(opacityPattern);
  const currentOpacity = parseAlpha(
    match?.[2] ?? match?.[3] ?? match?.[4] ?? undefined,
  );
  const nextOpacity = formatOpacity((currentOpacity ?? 1) * multiplier);

  if (match) {
    return rawTag.replace(
      opacityPattern,
      (attribute, prefix: string, double: string, single: string) => {
        if (double !== undefined) {
          return `${prefix}"${nextOpacity}"`;
        }

        if (single !== undefined) {
          return `${prefix}'${nextOpacity}'`;
        }

        return `${prefix}${nextOpacity}`;
      },
    );
  }

  const closingLength = /\/\s*>$/.test(rawTag) ? 2 : 1;

  return `${rawTag.slice(0, -closingLength)} ${opacityProperty}="${nextOpacity}"${rawTag.slice(-closingLength)}`;
}

function setStyleOpacity(
  styles: string,
  property: "fill" | "stroke",
  multiplier: number,
  presentationOpacity: string | undefined,
) {
  if (multiplier >= 0.999) {
    return styles;
  }

  const opacityProperty = `${property}-opacity`;
  const opacityPattern = new RegExp(
    `((?:^|;)\\s*${opacityProperty}\\s*:\\s*)([^;]+)`,
    "i",
  );
  const existingMatch = styles.match(opacityPattern);
  const existingValue = existingMatch?.[2].replace(/\s*!important\s*$/i, "");
  const currentOpacity =
    parseAlpha(existingValue ?? presentationOpacity) ?? 1;
  const nextOpacity = formatOpacity(currentOpacity * multiplier);

  if (existingMatch) {
    const important = existingMatch[2].match(/\s*!important\s*$/i)?.[0] ?? "";

    return styles.replace(
      opacityPattern,
      (declaration, prefix: string) =>
        `${prefix}${nextOpacity}${important}`,
    );
  }

  const separator = styles.trim() && !styles.trim().endsWith(";") ? ";" : "";

  return `${styles}${separator}${opacityProperty}:${nextOpacity}`;
}

function transformTagPaints(
  rawTag: string,
  replaceAll: boolean,
  targetColor: string | undefined,
) {
  const originalAttributes = getAttributes(rawTag);
  const originalStyles = getStyleDeclarations(originalAttributes.get("style"));
  const attributeMultipliers = new Map<"fill" | "stroke", number>();
  const styleMultipliers = new Map<"fill" | "stroke", number>();
  let withAttributes = rawTag.replace(
    /(\s(?:fill|stroke)\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (
      match,
      prefix: string,
      double: string,
      single: string,
      bare: string,
    ) => {
      const value = double ?? single ?? bare ?? "";
      const property = prefix.trim().split(/\s*=\s*/)[0].toLowerCase() as
        | "fill"
        | "stroke";
      const replacement = replacePaintValue(value, replaceAll, targetColor);

      if (replacement.replaced) {
        attributeMultipliers.set(property, replacement.alpha);
      }

      if (double !== undefined) {
        return `${prefix}"${replacement.value}"`;
      }

      if (single !== undefined) {
        return `${prefix}'${replacement.value}'`;
      }

      return `${prefix}${replacement.value}`;
    },
  );

  for (const [property, multiplier] of attributeMultipliers) {
    if (
      !originalStyles.has(property) &&
      originalStyles.has(`${property}-opacity`)
    ) {
      styleMultipliers.set(property, multiplier);
    }
  }

  withAttributes = withAttributes.replace(
    /(\sstyle\s*=\s*)(["'])([\s\S]*?)\2/gi,
    (match, prefix: string, quote: string, styles: string) => {
      let nextStyles = styles.replace(
        /((?:^|;)\s*(fill|stroke)\s*:\s*)([^;]+)/gi,
        (
          declaration,
          declarationPrefix: string,
          property: "fill" | "stroke",
          value: string,
        ) => {
          const replacement = replacePaintValue(
            value,
            replaceAll,
            targetColor,
          );

          if (replacement.replaced) {
            styleMultipliers.set(
              property.toLowerCase() as "fill" | "stroke",
              replacement.alpha,
            );
          }

          return `${declarationPrefix}${replacement.value}`;
        },
      );

      for (const [property, multiplier] of styleMultipliers) {
        nextStyles = setStyleOpacity(
          nextStyles,
          property,
          multiplier,
          originalAttributes.get(`${property}-opacity`),
        );
      }

      return `${prefix}${quote}${nextStyles}${quote}`;
    },
  );

  for (const [property, multiplier] of attributeMultipliers) {
    if (
      originalStyles.has(property) ||
      originalStyles.has(`${property}-opacity`)
    ) {
      continue;
    }

    withAttributes = setPresentationOpacity(
      withAttributes,
      property,
      multiplier,
    );
  }

  return withAttributes;
}

export function applyColorStrategy(
  source: string,
  result: ColorStrategyResult,
) {
  if (result.applied === "preserve") {
    return source;
  }

  const tokens = scanSvgTags(source);
  const stack: Array<{ name: string; excluded: boolean }> = [];
  const replaceAll = result.requested === "monochrome";
  const targetColor = replaceAll ? undefined : result.analysis.colors[0];
  const addDefaultFill = result.analysis.usesDefaultFill;
  let output = "";
  let cursor = 0;
  let rootProcessed = false;

  for (const token of tokens) {
    output += source.slice(cursor, token.start);
    cursor = token.end;

    if (token.closing) {
      output += token.raw;
      const matchingIndex = stack.findLastIndex(
        (entry) => entry.name === token.name,
      );

      if (matchingIndex >= 0) {
        stack.length = matchingIndex;
      }
      continue;
    }

    const parentExcluded = stack.at(-1)?.excluded ?? false;
    const excluded =
      parentExcluded || EXCLUDED_PALETTE_TAGS.has(token.name);
    let transformedTag = excluded
      ? token.raw
      : transformTagPaints(token.raw, replaceAll, targetColor);

    if (!rootProcessed && token.name === "svg") {
      rootProcessed = true;

      if (
        addDefaultFill &&
        !/\sfill\s*=/i.test(transformedTag) &&
        !/\sstyle\s*=\s*(["'])[\s\S]*?\bfill\s*:/i.test(transformedTag)
      ) {
        transformedTag = transformedTag.replace(
          /^<svg\b/i,
          '<svg fill="currentColor"',
        );
      }
    }

    output += transformedTag;

    if (!token.selfClosing) {
      stack.push({ name: token.name, excluded });
    }
  }

  return output + source.slice(cursor);
}

export function isColorStrategy(value: string): value is ColorStrategy {
  return ["auto", "preserve", "monochrome"].includes(value);
}
