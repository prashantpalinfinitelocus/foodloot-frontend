/* eslint-disable @next/next/no-img-element -- admin previews show arbitrary links; the Next image optimiser only allows listed hosts */
"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";

import { uploadImageAction } from "@/actions/admin/uploads.actions";
import { IMAGE_ACCEPT } from "@/constants/admin";
import { prepareImageForUpload, UPLOAD_FAILED } from "@/lib/admin/image-prepare";
import { validateImageFile, validateImageLink } from "@/lib/admin/image-validation";
import { cn } from "@/lib/utils/cn";

import { formatBytes } from "./file-drop-zone";
import { TextInput } from "./form";
import { UploadIcon } from "./icons";
import { ButtonTabs } from "./tabs";

type Mode = "upload" | "link";
type Preview = { src: string; name?: string; size?: number };

export interface ImageFieldProps {
  label: string;
  /** The stored value: a picture URL, or "" when unset. */
  value: string;
  onChange: (url: string) => void;
  error?: string;
  hint?: string;
  id?: string;
  /** Replaces the server action in tests and stories. */
  upload?: typeof uploadImageAction;
}

/** A picture field with two ways in: upload a file (through the Next server action) or paste an https link. */
/** Only web links, same-site paths and the browser's own blob previews may reach the <img>; anything else (javascript:, data:) is dropped. */
function previewSrc(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("blob:")) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return "";
}

export function ImageField({ label, value, onChange, error, hint, id, upload = uploadImageAction }: ImageFieldProps) {
  const fallbackId = useId();
  const fieldId = id ?? fallbackId;
  const input = useRef<HTMLInputElement>(null);
  // A field that already holds a link opens on it, so the Paste link tab is where an existing picture is edited.
  const [mode, setMode] = useState<Mode>(value ? "link" : "upload");
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileError, setFileError] = useState<string>();
  const [local, setLocal] = useState<Preview>();
  const [link, setLink] = useState(value);
  const [loadFailed, setLoadFailed] = useState(false);

  // Release the temporary thumbnail of a picked file once it is replaced or the field goes away.
  useEffect(() => () => (local?.src.startsWith("blob:") ? URL.revokeObjectURL(local.src) : undefined), [local]);

  // The progress bar is estimated: a server action reports no byte counts, so it eases toward 90% until the upload returns.
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => setProgress((p) => Math.min(90, p + (90 - p) * 0.12 + 1)), 150);
    return () => clearInterval(timer);
  }, [busy]);

  const linkError = mode === "link" ? validateImageLink(link) : undefined;
  const candidate = busy || mode === "upload" ? (local?.src ?? value) : link.trim() && !linkError ? link.trim() : "";
  const shown = previewSrc(candidate);

  const pick = async (file: File | null | undefined) => {
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) return setFileError(problem);
    setFileError(undefined);
    setLoadFailed(false);
    setLocal({ src: URL.createObjectURL(file), name: file.name, size: file.size });
    setProgress(4);
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", await prepareImageForUpload(file));
      const result = await upload(form);
      if (!result.ok) {
        setLocal(undefined);
        return setFileError(result.error.message);
      }
      setProgress(100);
      setLink(result.data.url);
      onChange(result.data.url);
    } catch {
      // The upload request itself failed (network, firewall, server): say so instead of crashing the page.
      setLocal(undefined);
      setFileError(UPLOAD_FAILED);
    } finally {
      setBusy(false);
    }
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void pick(event.dataTransfer.files[0]);
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setFileError(undefined);
    setLoadFailed(false);
    if (next === "link") setLink(value);
  };

  const onLink = (text: string) => {
    setLink(text);
    setLoadFailed(false);
    setLocal(undefined);
    onChange(validateImageLink(text) ? "" : text.trim());
  };

  const clear = () => {
    setLocal(undefined);
    setLink("");
    setFileError(undefined);
    setLoadFailed(false);
    onChange("");
  };

  const message = error ?? fileError ?? linkError ?? (loadFailed ? "This link didn't load as a picture. Check it opens in a browser." : undefined);

  return (
    <div className="flex flex-col gap-2" data-testid={`image-field-${fieldId}`}>
      <div className="flex items-center justify-between gap-3">
        <span id={`${fieldId}-label`} className="text-sm font-medium text-(--a-ink)">
          {label}
        </span>
        <ButtonTabs<Mode>
          ariaLabel={`${label} source`}
          active={mode}
          onChange={switchMode}
          items={[
            { key: "upload", label: "Upload" },
            { key: "link", label: "Paste link" },
          ]}
        />
      </div>

      {mode === "upload" ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
          className={cn(
            "flex min-h-28 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed bg-(--a-fill-soft) px-4 py-5 text-center",
            over ? "border-(--a-red) bg-(--a-red-soft)" : "border-[rgba(17,17,17,0.24)]",
            message && "border-(--a-red)",
          )}
        >
          <input
            ref={input}
            id={fieldId}
            type="file"
            accept={IMAGE_ACCEPT}
            aria-labelledby={`${fieldId}-label`}
            className="sr-only"
            onChange={(event) => {
              void pick(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <span className="flex size-9 items-center justify-center rounded-xl bg-(--a-fill)">
            <UploadIcon />
          </span>
          <p className="text-base font-medium">
            Drop a picture here or{" "}
            <button type="button" onClick={() => input.current?.click()} className="cursor-pointer text-(--a-red) underline">
              browse
            </button>
          </p>
          <p className="text-xs text-(--a-muted)">PNG, JPG, WebP or SVG, up to 5 MB</p>
        </div>
      ) : (
        <TextInput
          id={fieldId}
          inputMode="url"
          placeholder="https://"
          aria-labelledby={`${fieldId}-label`}
          value={link}
          onChange={(event) => onLink(event.target.value)}
          invalid={Boolean(message)}
        />
      )}

      {busy ? (
        <div className="flex flex-col gap-1">
          <div role="progressbar" aria-label="Uploading" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} className="h-1.5 overflow-hidden rounded-full bg-(--a-fill)">
            <div className="h-full rounded-full bg-(--a-red) transition-[width]" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-(--a-muted)">Uploading {local?.name}…</p>
        </div>
      ) : null}

      {shown ? (
        <div className="flex items-center gap-3 rounded-2xl border border-(--a-line) bg-white p-2">
          <img
            src={shown}
            alt={`${label} thumbnail`}
            onError={() => setLoadFailed(true)}
            onLoad={() => setLoadFailed(false)}
            className={cn("size-16 shrink-0 rounded-xl bg-(--a-fill) object-contain", loadFailed && "hidden")}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{local?.name ?? (shown.split("/").pop() || shown)}</span>
            <span className="truncate text-xs text-(--a-muted)">{local?.size ? `${formatBytes(local.size)} · ` : ""}{busy ? "Uploading" : value ? "Saved with the form" : ""}</span>
          </div>
          {!busy ? (
            <button type="button" onClick={clear} className="cursor-pointer px-2 text-sm font-medium text-(--a-red)">
              Remove
            </button>
          ) : null}
        </div>
      ) : null}

      {message ? (
        <p role="alert" className="text-xs text-(--a-red)">
          {message}
        </p>
      ) : hint ? (
        <p className="text-xs text-(--a-muted)">{hint}</p>
      ) : null}
    </div>
  );
}
