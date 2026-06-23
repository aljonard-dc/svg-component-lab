"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CodePreviewProps {
  code: string;
  filename: string;
}

type CopyState = "idle" | "copied" | "failed";

export function CodePreview({ code, filename }: CodePreviewProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current) {
        clearTimeout(resetTimer.current);
      }
    },
    [],
  );

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }

    if (resetTimer.current) {
      clearTimeout(resetTimer.current);
    }

    resetTimer.current = setTimeout(() => setCopyState("idle"), 1800);
  }

  function downloadCode() {
    const blob = new Blob([code], {
      type: "text/typescript;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section
      aria-label={`Generated code for ${filename}`}
      className="min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate font-mono text-xs font-medium text-slate-200">
            {filename}
          </p>
          {copyState === "failed" && (
            <p role="alert" className="mt-1 text-xs text-red-300">
              Clipboard access failed. Select the code manually.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            className="border-slate-700 bg-slate-900 text-slate-100 hover:border-slate-600 hover:bg-slate-800"
            onClick={copyCode}
            size="sm"
          >
            {copyState === "copied" ? (
              <Check aria-hidden="true" className="h-3.5 w-3.5" />
            ) : (
              <Copy aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            {copyState === "copied" ? "Copied" : "Copy code"}
          </Button>
          <Button
            className="border-slate-700 bg-slate-900 text-slate-100 hover:border-slate-600 hover:bg-slate-800"
            onClick={downloadCode}
            size="sm"
          >
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            Download
          </Button>
        </div>
      </div>
      <pre
        tabIndex={0}
        className="max-h-[28rem] overflow-auto p-5 font-mono text-[12px] leading-6 text-slate-200 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400"
      >
        <code>{code}</code>
      </pre>
    </section>
  );
}
