/* eslint-disable @next/next/no-img-element -- admin previews show arbitrary links; the Next image optimiser only allows listed hosts */
"use client";

import { useRef, useState, type ReactNode } from "react";

import { uploadImageAction } from "@/actions/admin/uploads.actions";
import { IMAGE_ACCEPT } from "@/constants/admin";
import { prepareImageForUpload, UPLOAD_FAILED } from "@/lib/admin/image-prepare";
import { validateImageFile, validateImageLink } from "@/lib/admin/image-validation";
import { cn } from "@/lib/utils/cn";

import { PlusIcon } from "./icons";

export interface ImageRowProps {
  label: string;
  /** "JPG or PNG, 1200 × 800" and the like. */
  spec: string;
  value: string;
  onChange: (url: string) => void;
  required?: boolean;
  error?: string;
  rounded?: "full" | "xl";
  /** Replaces the server action in tests. */
  upload?: typeof uploadImageAction;
}

/** One picture as a row: thumbnail, name, spec and a Replace / Add action (Figma 03, 04). Upload a file or paste a link. */
export function ImageRow({ label, spec, value, onChange, required, error, rounded = "xl", upload = uploadImageAction }: ImageRowProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [linking, setLinking] = useState(false);
  const [link, setLink] = useState("");
  const empty = !value;
  const message = error ?? problem;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) return setProblem(invalid);
    setProblem(undefined);
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", await prepareImageForUpload(file));
      const result = await upload(form);
      if (!result.ok) return setProblem(result.error.message);
      onChange(result.data.url);
    } catch {
      // The upload request itself failed (network, firewall, server): say so instead of crashing the page.
      setProblem(UPLOAD_FAILED);
    } finally {
      setBusy(false);
    }
  };

  const applyLink = (text: string) => {
    setLink(text);
    const invalid = text.trim() ? validateImageLink(text) : undefined;
    setProblem(invalid);
    if (!invalid && text.trim()) onChange(text.trim());
  };

  const thumb: ReactNode = (
    <span className={cn("flex size-14 shrink-0 items-center justify-center overflow-hidden bg-(--a-fill)", rounded === "full" ? "rounded-full" : "rounded-xl")}>
      {value ? <img src={value} alt={`${label} thumbnail`} className="size-full object-cover" /> : <PlusIcon className="text-(--a-muted)" />}
    </span>
  );

  return (
    <div className="flex flex-col gap-2" data-testid={`image-row-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className={cn("flex items-center gap-4 rounded-3xl border p-3 pr-6", empty ? "border-dashed border-[rgba(17,17,17,0.32)]" : "border-(--a-line) bg-white shadow-(--a-elev-1)", message && "border-(--a-red)")}>
        {thumb}
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-base font-medium leading-[1.4]">{label}</span>
          <span className={cn("truncate text-xs leading-[1.4]", empty && required ? "text-(--a-red)" : "text-(--a-muted)")}>
            {empty && required ? "Required · " : ""}
            {spec}
          </span>
        </div>
        <input ref={input} type="file" accept={IMAGE_ACCEPT} aria-label={`${label} file`} className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" onClick={() => input.current?.click()} disabled={busy} className="cursor-pointer text-base font-medium text-(--a-red) disabled:opacity-50">
          {busy ? "Uploading…" : empty ? "Add" : "Replace"}
        </button>
      </div>
      {linking ? (
        <input
          type="url"
          inputMode="url"
          aria-label={`${label} link`}
          placeholder="https://"
          value={link}
          onChange={(e) => applyLink(e.target.value)}
          className="h-10 w-full rounded-xl border border-(--a-line) bg-white px-3 text-base focus:border-(--a-ink) focus:outline-none"
        />
      ) : (
        <button type="button" onClick={() => setLinking(true)} className="cursor-pointer self-start px-1 text-xs text-(--a-muted) underline">
          Or paste a link
        </button>
      )}
      {message ? (
        <p role="alert" className="text-xs text-(--a-red)">
          {message}
        </p>
      ) : null}
    </div>
  );
}
