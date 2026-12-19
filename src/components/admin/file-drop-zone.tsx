"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";

import { peekVoucherText, type FilePeek } from "@/lib/admin/file-peek";
import { formatNumber } from "@/lib/admin/format";
import { cn } from "@/lib/utils/cn";

import { CloseIcon, UploadIcon } from "./icons";

interface FileDropZoneProps {
  file: File | null;
  onFile: (file: File | null) => void;
  accept?: string;
  hint?: string;
  error?: string;
  /** Called with what was read from the file (rows, columns, rewards named), or {} when none. */
  onPeek?: (peek: FilePeek) => void;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function Count({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col border-l border-(--a-line) px-5">
      <span className="text-xl font-bold leading-tight">{formatNumber(value)}</span>
      <span className="text-xs text-(--a-muted)">{label}</span>
    </div>
  );
}

/** The drop area, then (once a file is chosen) a chip with its name, size and the rows and columns found in it (Figma 07). */
export function FileDropZone({ file, onFile, accept = ".csv,.json", hint = "CSV or JSON, up to 20 MB", error, onPeek }: FileDropZoneProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [peeked, setPeeked] = useState<{ file: File; peek: FilePeek } | null>(null);
  const peek: FilePeek = file && peeked?.file === file ? peeked.peek : {};

  useEffect(() => {
    if (!file || !/\.(csv|json)$/i.test(file.name)) {
      onPeek?.({});
      return;
    }
    let live = true;
    const done = (next: FilePeek) => {
      if (!live) return;
      setPeeked({ file, peek: next });
      onPeek?.(next);
    };
    file
      .text()
      .then((text) => done(peekVoucherText(file.name, text)))
      .catch(() => done({}));
    return () => {
      live = false;
    };
    // onPeek is a state setter in practice; the file is the only input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    onFile(event.dataTransfer.files[0] ?? null);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* The whole box opens the file picker, not just "browse" (QA O-R7: clicking the upload area did nothing). */}
      <label
        htmlFor={id}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          "flex h-[180px] cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border border-dashed bg-linear-to-b from-white to-(--a-fill) text-center",
          over ? "border-(--a-red) bg-(--a-red-soft)" : "border-[rgba(17,17,17,0.4)]",
          error && "border-(--a-red)",
        )}
      >
        <input ref={input} id={id} type="file" accept={accept} className="sr-only" onChange={(event) => onFile(event.target.files?.[0] ?? null)} />
        <span className="flex size-12 items-center justify-center rounded-xl border border-(--a-line) bg-white shadow-(--a-elev-1)">
          <UploadIcon />
        </span>
        <p className="admin-title text-xl">
          Drop your file here, or{" "}
          <span className="text-(--a-red)">browse</span>
        </p>
        <p className="text-xs text-(--a-muted)">{hint}</p>
      </label>
      {file ? (
        <div className="flex items-center rounded-3xl border border-(--a-line) bg-white py-3 pl-4 pr-4 shadow-(--a-elev-1)">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-base font-medium">{file.name}</span>
            <span className="text-xs text-(--a-muted)">{formatBytes(file.size)} · added just now</span>
          </div>
          {peek.rows !== undefined ? <Count value={peek.rows} label="rows found" /> : null}
          {peek.columns !== undefined ? <Count value={peek.columns} label="columns found" /> : null}
          <button type="button" onClick={() => onFile(null)} aria-label="Choose a different file" className="ml-4 cursor-pointer rounded-lg p-1.5 text-(--a-muted) hover:bg-(--a-fill)">
            <CloseIcon />
          </button>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-(--a-red)">
          {error}
        </p>
      ) : null}
    </div>
  );
}
