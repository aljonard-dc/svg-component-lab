import { transform } from "@svgr/core";
import jsxPlugin from "@svgr/plugin-jsx";
import * as prettier from "prettier";
import { ConverterError } from "@/lib/converter/converter-error";
import { isValidComponentName } from "@/lib/converter/component-name";
import {
  analyzeSvgColors,
  applyColorStrategy,
  getColorStrategyResult,
} from "@/lib/converter/color-strategy";
import { sanitizeSvg } from "@/lib/converter/sanitize-svg";
import type { ColorStrategy } from "@/types/converter";

interface ConvertSvgOptions {
  source: string;
  componentName: string;
  colorStrategy?: ColorStrategy;
}

function addComponentContract(
  code: string,
  componentName: string,
  rootClassName?: string,
) {
  const signature = new RegExp(
    `const ${componentName} = \\(props: SVGProps<SVGSVGElement>\\) =>`,
  );
  const classNameExpression = rootClassName
    ? `{[${JSON.stringify(rootClassName)}, className].filter(Boolean).join(" ")}`
    : "{className}";
  let nextCode = code.replace(
    signature,
    `const ${componentName} = ({
  size,
  className,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) =>`,
  );

  nextCode = nextCode.replace(
    "<svg",
    "<svg {...(size ? { width: size, height: size } : {})}",
  );

  if (rootClassName) {
    nextCode = nextCode.replace(
      /\sclassName=(?:"[^"]*"|'[^']*')/,
      ` className=${classNameExpression}`,
    );
  } else {
    nextCode = nextCode.replace(
      "{...props}",
      `className=${classNameExpression} {...props}`,
    );
  }

  if (
    !nextCode.includes("size?: number") ||
    !nextCode.includes("className=") ||
    !nextCode.includes("{...props}")
  ) {
    throw new ConverterError(
      "INVALID_COMPONENT_OUTPUT",
      "The SVG could not be converted into a complete React component.",
      422,
    );
  }

  return nextCode;
}

export async function convertSvg({
  source,
  componentName,
  colorStrategy = "auto",
}: ConvertSvgOptions) {
  if (!isValidComponentName(componentName)) {
    throw new ConverterError(
      "INVALID_COMPONENT_NAME",
      "The component name is invalid.",
      400,
    );
  }

  const sanitized = sanitizeSvg(source);
  const colorAnalysis = analyzeSvgColors(sanitized.source);
  const colorResult = getColorStrategyResult(colorAnalysis, colorStrategy);
  const transformedSource = applyColorStrategy(
    sanitized.source,
    colorResult,
  );

  try {
    const transformed = await transform(
      transformedSource,
      {
        dimensions: false,
        expandProps: "end",
        jsxRuntime: "automatic",
        plugins: [jsxPlugin],
        prettier: false,
        typescript: true,
      },
      { componentName },
    );
    const contracted = addComponentContract(
      transformed,
      componentName,
      sanitized.rootClassName,
    );
    const code = await prettier.format(contracted, {
      parser: "typescript",
      semi: true,
      singleQuote: false,
    });

    if (!code.trim()) {
      throw new ConverterError(
        "EMPTY_COMPONENT_OUTPUT",
        "The SVG conversion produced no component code.",
        422,
      );
    }

    return {
      code,
      previewSvg: transformedSource,
      colorResult,
    };
  } catch (error: unknown) {
    if (error instanceof ConverterError) {
      throw error;
    }

    console.error("SVG conversion failed", {
      message: error instanceof Error ? error.message : "Unknown error",
    });

    throw new ConverterError(
      "SVG_TRANSFORM_FAILED",
      "The SVG could not be converted. Check that the file contains valid SVG markup.",
      422,
    );
  }
}
