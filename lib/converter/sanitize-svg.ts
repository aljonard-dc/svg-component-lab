import { ConverterError } from "@/lib/converter/converter-error";

interface SanitizedSvg {
  source: string;
  rootClassName?: string;
}

const ROOT_ATTRIBUTE_PATTERN =
  /\s([A-Za-z_:][\w:.-]*)\s*=\s*(["'])([\s\S]*?)\2/g;

function decodeNumericEntities(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&#([0-9]+);?/g, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 10)),
    );
}

function getRootOpeningTag(source: string) {
  const match = source.match(/^<svg\b[^>]*>/i);

  if (!match) {
    throw new ConverterError(
      "INVALID_SVG_ROOT",
      "The uploaded file does not contain a valid SVG root element.",
      422,
    );
  }

  return match[0];
}

function getRootAttributes(openingTag: string) {
  const attributes = new Map<string, string>();

  for (const match of openingTag.matchAll(ROOT_ATTRIBUTE_PATTERN)) {
    attributes.set(match[1].toLowerCase(), match[3]);
  }

  return attributes;
}

function parseDimension(value: string | undefined) {
  if (!value) {
    return null;
  }

  const match = value.trim().match(/^(\d+(?:\.\d+)?)(?:px)?$/i);
  const parsed = match ? Number.parseFloat(match[1]) : Number.NaN;

  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function assertSafeContent(source: string) {
  const decodedSource = decodeNumericEntities(source);

  if (/<!DOCTYPE|<!ENTITY/i.test(decodedSource)) {
    throw new ConverterError(
      "UNSAFE_SVG_CONTENT",
      "This SVG contains unsupported or unsafe content.",
      422,
    );
  }

  if (/<(script|foreignObject|iframe|object|embed)\b/i.test(decodedSource)) {
    throw new ConverterError(
      "UNSAFE_SVG_CONTENT",
      "This SVG contains unsupported or unsafe content.",
      422,
    );
  }

  if (/<[A-Za-z][^>]*\son[A-Za-z]+\s*=/i.test(decodedSource)) {
    throw new ConverterError(
      "UNSAFE_SVG_EVENT",
      "This SVG contains unsupported event handler attributes.",
      422,
    );
  }

  if (
    /javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/i.test(decodedSource)
  ) {
    throw new ConverterError(
      "UNSAFE_SVG_URL",
      "This SVG contains an unsafe resource reference.",
      422,
    );
  }

  if (
    /<style\b[\s\S]*?(?:@import|expression\s*\(|-moz-binding|behavior\s*:)/i.test(
      decodedSource,
    )
  ) {
    throw new ConverterError(
      "UNSAFE_SVG_STYLE",
      "This SVG contains an unsupported external style reference.",
      422,
    );
  }

  for (const match of decodedSource.matchAll(
    /\b(?:href|xlink:href|src)\s*=\s*(["'])([\s\S]*?)\1/gi,
  )) {
    const reference = match[2].replace(/[\u0000-\u0020]+/g, "");

    if (reference && !reference.startsWith("#")) {
      throw new ConverterError(
        "UNSAFE_SVG_REFERENCE",
        "This SVG contains an unsupported external resource reference.",
        422,
      );
    }
  }

  for (const match of decodedSource.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gi)) {
    const reference = match[2].replace(/[\u0000-\u0020]+/g, "");

    if (!reference.startsWith("#")) {
      throw new ConverterError(
        "UNSAFE_SVG_REFERENCE",
        "This SVG contains an unsupported external resource reference.",
        422,
      );
    }
  }
}

function assertInternalReferencesExist(source: string) {
  const decodedSource = decodeNumericEntities(source);
  const ids = new Set(
    Array.from(
      decodedSource.matchAll(/\bid\s*=\s*(["'])([\s\S]*?)\1/gi),
      (match) => match[2],
    ),
  );
  const references = new Set<string>();

  for (const match of decodedSource.matchAll(
    /\b(?:href|xlink:href)\s*=\s*(["'])#([\s\S]*?)\1/gi,
  )) {
    references.add(match[2]);
  }

  for (const match of decodedSource.matchAll(
    /url\(\s*(["']?)#([^)'"]+)\1\s*\)/gi,
  )) {
    references.add(match[2]);
  }

  for (const reference of references) {
    if (!ids.has(reference)) {
      throw new ConverterError(
        "BROKEN_SVG_REFERENCE",
        "This SVG contains an internal reference that cannot be resolved.",
        422,
      );
    }
  }
}

function normalizeRoot(source: string) {
  const openingTag = getRootOpeningTag(source);
  const attributes = getRootAttributes(openingTag);
  const existingViewBox = attributes.get("viewbox");
  const width = parseDimension(attributes.get("width"));
  const height = parseDimension(attributes.get("height"));

  if (!existingViewBox && (!width || !height)) {
    throw new ConverterError(
      "MISSING_VIEWBOX",
      "A reliable viewBox could not be determined from this SVG.",
      422,
    );
  }

  const rootClassName = attributes.get("class");
  let nextOpeningTag = openingTag
    .replace(/\swidth\s*=\s*(["'])[\s\S]*?\1/i, "")
    .replace(/\sheight\s*=\s*(["'])[\s\S]*?\1/i, "");

  if (!existingViewBox && width && height) {
    nextOpeningTag = nextOpeningTag.replace(
      /^<svg\b/i,
      `<svg viewBox="0 0 ${width} ${height}"`,
    );
  }

  if (!attributes.has("xmlns")) {
    nextOpeningTag = nextOpeningTag.replace(
      /^<svg\b/i,
      '<svg xmlns="http://www.w3.org/2000/svg"',
    );
  }

  return {
    source: source.replace(openingTag, nextOpeningTag),
    rootClassName,
  };
}

export function sanitizeSvg(input: string): SanitizedSvg {
  const withoutBom = input.replace(/^\uFEFF/, "");
  const withoutXmlDeclaration = withoutBom.replace(
    /^\s*<\?xml[\s\S]*?\?>\s*/i,
    "",
  );
  const withoutComments = withoutXmlDeclaration.replace(
    /<!--[\s\S]*?-->/g,
    "",
  );
  const withoutMetadata = withoutComments.replace(
    /<metadata\b[\s\S]*?<\/metadata>/gi,
    "",
  );
  const source = withoutMetadata.trim();

  if (
    !/^<svg\b/i.test(source) ||
    !/(?:<\/svg>|<svg\b[^>]*\/>)\s*$/i.test(source)
  ) {
    throw new ConverterError(
      "INVALID_SVG_ROOT",
      "The uploaded file does not contain a valid SVG root element.",
      422,
    );
  }

  if (/<\?(?!xml)/i.test(source)) {
    throw new ConverterError(
      "UNSAFE_SVG_CONTENT",
      "This SVG contains unsupported processing instructions.",
      422,
    );
  }

  assertSafeContent(source);
  assertInternalReferencesExist(source);

  const normalized = normalizeRoot(source);

  return {
    source: normalized.source,
    rootClassName: normalized.rootClassName,
  };
}
