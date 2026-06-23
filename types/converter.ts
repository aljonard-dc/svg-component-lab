export type ConverterFileStatus =
  | "ready"
  | "validating"
  | "converting"
  | "completed"
  | "failed"
  | "preview-only";

export type ConverterFileKind = "svg" | "png";

export type ColorStrategy = "auto" | "preserve" | "monochrome";

export type AppliedColorStrategy = "preserve" | "current-color";

export interface SvgColorAnalysis {
  colorCount: number;
  colors: string[];
  hasComplexPaint: boolean;
  hasGradients: boolean;
  hasPatterns: boolean;
  hasPaintReferences: boolean;
  hasEmbeddedStyles: boolean;
  hasUnsupportedPaint: boolean;
  usesCurrentColor: boolean;
  usesDefaultFill: boolean;
}

export interface ColorStrategyResult {
  requested: ColorStrategy;
  applied: AppliedColorStrategy;
  analysis: SvgColorAnalysis;
  message: string;
  warning?: string;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ConverterFileItem {
  id: string;
  file: File;
  kind: ConverterFileKind;
  status: ConverterFileStatus;
  componentName?: string;
  code?: string;
  previewUrl?: string;
  dimensions?: ImageDimensions;
  outputFilename?: string;
  error?: string;
  colorStrategy?: ColorStrategy;
  colorAnalysis?: SvgColorAnalysis;
}

export interface ConvertSvgSuccessResponse {
  success: true;
  data: {
    originalName: string;
    componentName: string;
    filename: string;
    code: string;
    previewSvg: string;
    colorResult: ColorStrategyResult;
  };
}

export interface ConvertSvgErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ConvertSvgResponse =
  | ConvertSvgSuccessResponse
  | ConvertSvgErrorResponse;
