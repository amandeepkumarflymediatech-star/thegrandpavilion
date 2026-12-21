'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Image as ImageIcon,
  X,
  Loader2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
} from 'lucide-react';
import { Pagination } from './Pagination';

interface UploadedFileItem {
  name: string;
  url: string;
  size: number;
  updatedAt: string;
}

interface OgImageFieldProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder?: 'og' | 'blog' | 'pages' | 'general';
  placeholder?: string;
  hint?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function OgImageField({
  label = 'OG Image (URL or Local Upload)',
  value,
  onChange,
  folder = 'og',
  placeholder = '/uploads/og/your-image.jpg or https://...',
  hint = 'Recommended 1200×630 px • PNG, JPG, WEBP, GIF, AVIF (max 5 MB)',
}: OgImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryFiles, setLibraryFiles] = useState<UploadedFileItem[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryPage, setLibraryPage] = useState(1);

  const loadLibrary = useCallback(async () => {
    setLibraryLoading(true);
    try {
      const res = await fetch(`/api/admin/upload/?folder=${encodeURIComponent(folder)}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setLibraryFiles(Array.isArray(data.files) ? data.files : []);
      }
    } catch {
      // ignore
    } finally {
      setLibraryLoading(false);
    }
  }, [folder]);

  useEffect(() => {
    if (showLibrary) {
      void loadLibrary();
    }
  }, [showLibrary, loadLibrary]);

  function notify(type: 'ok' | 'err', text: string) {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 5000);
  }

  async function uploadFile(file: File) {
    setUploading(true);
    setStatusMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);

      const res = await fetch('/api/admin/upload/', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload image');
      }

      onChange(data.url);
      notify('ok', `Uploaded ${data.filename} (${formatBytes(data.size)})`);
      if (showLibrary) {
        await loadLibrary();
      }
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleDeleteUploaded(targetUrl: string) {
    if (!confirm('Delete this uploaded image file from server storage?')) return;
    try {
      const res = await fetch(`/api/admin/upload/?url=${encodeURIComponent(targetUrl)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      if (value === targetUrl) onChange('');
      notify('ok', 'Uploaded image removed.');
      await loadLibrary();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to delete image');
    }
  }

  const perPage = 4;
  const totalPages = Math.max(1, Math.ceil(libraryFiles.length / perPage));
  const safePage = Math.min(libraryPage, totalPages);
  const pagedFiles = libraryFiles.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/60 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold uppercase tracking-wide text-neutral-700">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setShowLibrary((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#af872f] hover:text-[#af872f]"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          {showLibrary ? 'Hide Uploaded Library' : 'Browse Uploaded Images'}
        </button>
      </div>

      {/* Direct URL Input */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#af872f]"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Clear OG Image"
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-neutral-300 bg-white p-2 text-neutral-500 hover:border-red-300 hover:text-red-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Local Upload Dropzone + Live Preview */}
      <div className="grid gap-3 sm:grid-cols-12">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void uploadFile(dropped);
          }}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-4 text-center transition ${
            value ? 'sm:col-span-7' : 'sm:col-span-12'
          } ${
            dragActive
              ? 'border-[#af872f] bg-amber-50/70'
              : 'border-neutral-300 bg-white hover:border-[#af872f]/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (picked) void uploadFile(picked);
            }}
          />

          <div className="flex flex-col items-center gap-1.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-50 text-[#af872f]">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
            </div>
            <p className="text-xs font-semibold text-neutral-800">
              {uploading
                ? 'Uploading local image...'
                : 'Drag & drop an image from your computer, or'}
            </p>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="mt-0.5 inline-flex items-center gap-1.5 rounded-lg bg-[#af872f] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#c79a39] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload From Computer
            </button>
            <p className="mt-1 text-[11px] text-neutral-500">{hint}</p>
          </div>
        </div>

        {/* Live OG Preview Card */}
        {value && (
          <div className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-2.5 sm:col-span-5">
            <div className="relative flex aspect-[1200/630] w-full items-center justify-center overflow-hidden rounded-lg border border-neutral-100 bg-neutral-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt="OG preview"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-neutral-500">
              <span className="inline-flex items-center gap-1 truncate font-mono">
                <ImageIcon className="h-3 w-3 shrink-0 text-[#af872f]" />
                {value}
              </span>
            </div>
          </div>
        )}
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
            statusMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Paginated Uploaded Library */}
      {showLibrary && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-neutral-600">
              Uploaded Local Images ({libraryFiles.length})
            </span>
            {libraryLoading && (
              <span className="text-[11px] text-neutral-400">Refreshing...</span>
            )}
          </div>

          {libraryFiles.length === 0 ? (
            <p className="py-4 text-center text-xs text-neutral-500">
              No local images uploaded yet. Upload your first image above.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {pagedFiles.map((item) => {
                  const selected = value === item.url;
                  return (
                    <div
                      key={item.url}
                      className={`flex items-center gap-2.5 rounded-lg border p-2 ${
                        selected
                          ? 'border-[#af872f] bg-amber-50/50'
                          : 'border-neutral-200 bg-neutral-50/50'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.name}
                        className="h-12 w-16 shrink-0 rounded border border-neutral-200 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-neutral-800">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-neutral-400">
                          {formatBytes(item.size)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onChange(item.url)}
                          className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                            selected
                              ? 'bg-[#af872f] text-white'
                              : 'border border-neutral-300 bg-white text-neutral-700 hover:border-[#af872f]'
                          }`}
                        >
                          {selected ? 'Selected' : 'Use'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteUploaded(item.url)}
                          title="Delete uploaded file"
                          className="rounded-lg p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Pagination
                page={safePage}
                totalItems={libraryFiles.length}
                perPage={perPage}
                onPageChange={setLibraryPage}
                label="uploaded images"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
