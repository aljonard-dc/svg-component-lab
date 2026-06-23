"use client";

import { Inbox } from "lucide-react";
import { FileListItem } from "@/components/converter/file-list-item";
import type { ColorStrategy, ConverterFileItem } from "@/types/converter";

interface FileListProps {
  items: ConverterFileItem[];
  getNameError: (item: ConverterFileItem) => string | undefined;
  onColorStrategyChange: (id: string, strategy: ColorStrategy) => void;
  onComponentNameChange: (id: string, value: string) => void;
  onConvert: (id: string) => void;
  onRemove: (id: string) => void;
}

export function FileList({
  items,
  getNameError,
  onColorStrategyChange,
  onComponentNameChange,
  onConvert,
  onRemove,
}: FileListProps) {
  if (items.length === 0) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 px-6 text-center">
        <Inbox aria-hidden="true" className="h-7 w-7 text-slate-400" />
        <h2 className="mt-3 text-sm font-semibold text-slate-800">
          No files in the workspace
        </h2>
        <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
          Add SVG files to convert or PNG files to keep beside them as visual
          references.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <FileListItem
          item={item}
          key={item.id}
          nameError={getNameError(item)}
          onColorStrategyChange={onColorStrategyChange}
          onComponentNameChange={onComponentNameChange}
          onConvert={onConvert}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
}
