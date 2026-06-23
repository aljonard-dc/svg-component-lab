import { NextResponse } from "next/server";
import { deriveComponentName } from "@/lib/converter/component-name";
import { ConverterError } from "@/lib/converter/converter-error";
import { isColorStrategy } from "@/lib/converter/color-strategy";
import { MAX_SVG_FILE_SIZE, SVG_MIME_TYPES } from "@/lib/converter/constants";
import { convertSvg } from "@/lib/converter/convert-svg";
import type { ConvertSvgResponse } from "@/types/converter";

export const runtime = "nodejs";

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json<ConvertSvgResponse>(
    {
      success: false,
      error: { code, message },
    },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length"));
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

  if (!contentType.startsWith("multipart/form-data")) {
    return errorResponse(
      "UNSUPPORTED_REQUEST_TYPE",
      "Send the SVG as multipart form data.",
      415,
    );
  }

  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_SVG_FILE_SIZE + 512 * 1024
  ) {
    return errorResponse(
      "FILE_TOO_LARGE",
      "The SVG file is larger than 5 MB.",
      413,
    );
  }

  try {
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return errorResponse(
        "INVALID_FORM_DATA",
        "The upload request could not be read.",
        400,
      );
    }

    const uploadedFile = formData.get("file");
    const requestedName = formData.get("componentName");
    const requestedColorStrategy = formData.get("colorStrategy");

    if (!(uploadedFile instanceof File)) {
      return errorResponse(
        "MISSING_FILE",
        "Choose an SVG file to convert.",
        400,
      );
    }

    if (!uploadedFile.name.toLowerCase().endsWith(".svg")) {
      return errorResponse(
        "UNSUPPORTED_FILE_TYPE",
        "Only SVG files can be converted.",
        415,
      );
    }

    if (!SVG_MIME_TYPES.has(uploadedFile.type.toLowerCase())) {
      return errorResponse(
        "UNSUPPORTED_MEDIA_TYPE",
        "This file does not have a supported SVG media type.",
        415,
      );
    }

    if (uploadedFile.size > MAX_SVG_FILE_SIZE) {
      return errorResponse(
        "FILE_TOO_LARGE",
        "The SVG file is larger than 5 MB.",
        413,
      );
    }

    const componentName =
      typeof requestedName === "string" && requestedName.trim()
        ? requestedName.trim()
        : deriveComponentName(uploadedFile.name);

    if (
      requestedColorStrategy !== null &&
      (typeof requestedColorStrategy !== "string" ||
        !isColorStrategy(requestedColorStrategy))
    ) {
      return errorResponse(
        "INVALID_COLOR_STRATEGY",
        "Choose a valid color mode.",
        400,
      );
    }

    const colorStrategy =
      typeof requestedColorStrategy === "string"
        ? requestedColorStrategy
        : "auto";
    const source = await uploadedFile.text();
    const result = await convertSvg({
      source,
      componentName,
      colorStrategy,
    });

    return NextResponse.json<ConvertSvgResponse>(
      {
        success: true,
        data: {
          originalName: uploadedFile.name,
          componentName,
          filename: `${componentName}.tsx`,
          code: result.code,
          previewSvg: result.previewSvg,
          colorResult: result.colorResult,
        },
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error: unknown) {
    if (error instanceof ConverterError) {
      return errorResponse(error.code, error.message, error.status);
    }

    return errorResponse(
      "UNEXPECTED_CONVERSION_ERROR",
      "The SVG could not be converted because of an unexpected server error.",
      500,
    );
  }
}
