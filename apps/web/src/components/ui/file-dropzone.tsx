"use client";

import { useCallback, useId, useRef, useState, type DragEvent } from "react";
import { cn } from "@/lib/cn";
import { FileText, UploadCloud, X } from "./icon";

interface FileDropzoneProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
  accept?: string;
  maxSizeMb?: number;
  label?: string;
  hint?: string;
  error?: string | null;
}

export function FileDropzone({
  file,
  onFileChange,
  accept = "application/pdf",
  maxSizeMb = 10,
  label = "Upload your resume",
  hint = "PDF · up to 10 MB",
  error
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);

  const validate = useCallback(
    (f: File): string | null => {
      if (accept && f.type !== accept) {
        return `Only ${accept} files are supported.`;
      }
      if (f.size > maxSizeMb * 1024 * 1024) {
        return `File too large. Max ${maxSizeMb} MB.`;
      }
      return null;
    },
    [accept, maxSizeMb]
  );

  const accept_ = useCallback(
    (f: File | null | undefined) => {
      if (!f) return;
      const err = validate(f);
      if (err) {
        setInternalError(err);
        onFileChange(null);
        return;
      }
      setInternalError(null);
      onFileChange(f);
    },
    [onFileChange, validate]
  );

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    accept_(e.dataTransfer.files?.[0]);
  };

  const displayError = error ?? internalError;

  return (
    <div className="w-full">
      {file ? (
        <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-[var(--control-inset-bg)] px-4 py-3.5 shadow-[var(--shadow-xs)]">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-color)] bg-surface-3/80 text-fg-muted">
            <FileText size={18} strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-fg">{file.name}</div>
            <div className="text-xs text-fg-subtle">
              {(file.size / 1024).toFixed(1)} KB · {file.type || "PDF"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onFileChange(null);
              setInternalError(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-fg-subtle transition-colors duration-150 hover:bg-surface-3 hover:text-[var(--error)] focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]"
            aria-label="Remove file"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
          }}
          onDrop={onDrop}
          className={cn(
            "group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-dashed bg-[var(--control-inset-bg)] px-8 py-12 text-center transition-[border-color,background-color,box-shadow] duration-200 ease-out",
            isDragging
              ? "border-[var(--brand-primary)]/45 bg-[var(--brand-soft)] shadow-[var(--shadow-xs)]"
              : "border-[var(--border-strong)] hover:border-[var(--border-strong)] hover:bg-surface-3/35"
          )}
        >
          <span
            className={cn(
              "flex size-12 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-3/60 text-fg-muted transition-transform duration-200",
              "group-hover:border-[var(--border-strong)]",
              isDragging && "scale-[1.03] border-[var(--brand-primary)]/30 text-[var(--brand-primary)]"
            )}
          >
            <UploadCloud size={22} strokeWidth={1.75} />
          </span>
          <div className="font-display text-[15px] font-semibold tracking-tight text-fg">
            {isDragging ? "Drop PDF here" : label}
          </div>
          <div className="text-xs leading-relaxed text-fg-muted">
            <span className="text-[var(--brand-primary)] underline-offset-[3px] group-hover:underline">
              Browse files
            </span>{" "}
            <span className="text-fg-subtle">or drag · {hint}</span>
          </div>
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={accept}
            className="sr-only"
            onChange={(e) => accept_(e.target.files?.[0])}
          />
        </label>
      )}

      {displayError ? (
        <p className="mt-2 text-xs text-[var(--error)]">{displayError}</p>
      ) : null}
    </div>
  );
}
