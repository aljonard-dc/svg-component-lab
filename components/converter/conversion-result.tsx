"use client";

import Image from "next/image";
import { Braces, Eye } from "lucide-react";
import { CodePreview } from "@/components/converter/code-preview";

interface ConversionResultProps {
  code: string;
  componentName: string;
  filename: string;
  previewUrl?: string;
}

export function ConversionResult({
  code,
  componentName,
  filename,
  previewUrl,
}: ConversionResultProps) {
  return (
    <div className="mt-5 grid gap-4 border-t border-slate-200 pt-5 lg:grid-cols-[minmax(13rem,0.65fr)_minmax(0,1.35fr)]">
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-700">
          <Eye aria-hidden="true" className="h-4 w-4 text-blue-700" />
          Sanitized preview
        </div>
        <div className="preview-grid flex min-h-64 items-center justify-center p-8">
          {previewUrl ? (
            <Image
              alt={`${componentName} SVG preview`}
              className="max-h-44 w-auto max-w-full object-contain text-slate-950"
              height={176}
              src={previewUrl}
              unoptimized
              width={176}
            />
          ) : (
            <Braces aria-hidden="true" className="h-10 w-10 text-slate-300" />
          )}
        </div>
        <div className="border-t border-slate-200 px-4 py-3">
          <p className="font-mono text-xs text-slate-600">
            &lt;{componentName}{" "}size=&#123;32&#125; /&gt;
          </p>
        </div>
      </section>

      <CodePreview code={code} filename={filename} />
    </div>
  );
}
