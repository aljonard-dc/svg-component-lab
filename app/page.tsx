import { Braces, LockKeyhole, ScanLine } from "lucide-react";
import { ConverterWorkspace } from "@/components/converter/converter-workspace";

export default function Home() {
  return (
    <main className="flex-1">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <header className="mb-8 grid gap-7 lg:mb-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-800">
              <Braces aria-hidden="true" className="h-3.5 w-3.5" />
              SVG to React workbench
            </div>
            <h1 className="mt-5 max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-slate-950 sm:text-5xl lg:text-[3.6rem]">
              Turn SVG files into typed React components.
            </h1>
            <p className="mt-5 max-w-2xl text-pretty text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Validate, sanitize, convert, preview, and export production-ready
              TSX without sending files to permanent storage.
            </p>
          </div>

          <div className="grid max-w-md gap-3 sm:grid-cols-2 lg:max-w-xs lg:grid-cols-1">
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white/70 p-3.5">
              <LockKeyhole
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
              />
              <p className="text-sm leading-5 text-slate-600">
                Processed in memory and not permanently stored.
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white/70 p-3.5">
              <ScanLine
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
              />
              <p className="text-sm leading-5 text-slate-600">
                Unsafe SVG content is rejected before conversion.
              </p>
            </div>
          </div>
        </header>

        <ConverterWorkspace />

        <footer className="mt-6 flex flex-col gap-2 px-2 text-xs leading-5 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>SVG converts to TSX. PNG remains preview-only.</p>
          <p className="font-mono">
            SVGProps / size prop / className / viewBox
          </p>
        </footer>
      </div>
    </main>
  );
}
