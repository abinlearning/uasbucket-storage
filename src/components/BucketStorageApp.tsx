"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatBytes } from "@/lib/format";

interface BucketItem {
  id: string;
  name: string;
  description: string | null;
  fileCount: number;
  folderCount: number;
  usedBytes: number;
}

interface FolderItem {
  id: string;
  name: string;
  bucketId: string;
  bucketName?: string;
  parentId: string | null;
  fileCount: number;
  subfolderCount: number;
  createdAt: string;
}

interface FileItem {
  id: string;
  name: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  bucketId: string;
  bucketName: string;
  folderId: string | null;
  folderName: string | null;
  storageType: string;
  createdAt: string;
}

interface Breadcrumb {
  id: string;
  name: string;
}

type ToastType = "success" | "error" | "info";

function getFileIcon(ext: string) {
  switch (ext.toLowerCase()) {
    case "xlsx":
      return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
    case "jpg":
    case "jpeg":
      return <ImageIcon className="h-5 w-5 text-amber-600" />;
    case "docx":
      return <FileText className="h-5 w-5 text-blue-600" />;
    default:
      return <FileText className="h-5 w-5 text-rose-600" />;
  }
}

function formatDate(dateStr: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

export default function BucketStorageApp() {
  const [buckets, setBuckets] = useState<BucketItem[]>([]);
  const [totalBytes, setTotalBytes] = useState(0);
  const [selectedBucketId, setSelectedBucketId] = useState<string | null>(null);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([]);
  const [searchMode, setSearchMode] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchScope, setSearchScope] = useState<"bucket" | "all">("bucket");

  const [loadingBuckets, setLoadingBuckets] = useState(true);
  const [loadingItems, setLoadingItems] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [showBucketModal, setShowBucketModal] = useState(false);
  const [newBucketName, setNewBucketName] = useState("");
  const [newBucketDesc, setNewBucketDesc] = useState("");

  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedBucket = buckets.find((b) => b.id === selectedBucketId) ?? null;

  const notify = useCallback((message: string, type: ToastType = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3800);
  }, []);

  const fetchBuckets = useCallback(
    async (preferBucketId?: string | null) => {
      setLoadingBuckets(true);
      try {
        const res = await fetch("/api/buckets", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal memuat bucket");

        const list: BucketItem[] = data.buckets || [];
        setBuckets(list);
        setTotalBytes(data.totalBytes || 0);

        if (list.length === 0) {
          setSelectedBucketId(null);
        } else if (preferBucketId && list.some((b) => b.id === preferBucketId)) {
          setSelectedBucketId(preferBucketId);
        } else {
          setSelectedBucketId((prev) =>
            prev && list.some((b) => b.id === prev) ? prev : list[0].id
          );
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : "Gagal memuat bucket", "error");
      } finally {
        setLoadingBuckets(false);
      }
    },
    [notify]
  );

  const fetchItems = useCallback(async () => {
    const trimmed = searchQuery.trim();
    if (!selectedBucketId && !(trimmed && searchScope === "all")) {
      setFolders([]);
      setFiles([]);
      setBreadcrumbs([]);
      return;
    }

    setLoadingItems(true);
    try {
      const params = new URLSearchParams();
      if (selectedBucketId) params.set("bucketId", selectedBucketId);
      if (currentFolderId && !trimmed) params.set("folderId", currentFolderId);
      if (trimmed) {
        params.set("q", trimmed);
        params.set("scope", searchScope);
      }

      const res = await fetch(`/api/items?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat isi bucket");

      setFolders(data.folders || []);
      setFiles(data.files || []);
      setBreadcrumbs(data.breadcrumbs || []);
      setSearchMode(data.mode === "search");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memuat data", "error");
    } finally {
      setLoadingItems(false);
    }
  }, [selectedBucketId, currentFolderId, searchQuery, searchScope, notify]);

  useEffect(() => {
    fetchBuckets();
  }, [fetchBuckets]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  const handleSelectBucket = (bucketId: string) => {
    setSelectedBucketId(bucketId);
    setCurrentFolderId(null);
    setSearchQuery("");
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat data default");
      notify(data.message || "5 bucket wajib berhasil dibuat.");
      await fetchBuckets();
      await fetchItems();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal inisialisasi bucket", "error");
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/buckets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBucketName, description: newBucketDesc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat bucket");

      setShowBucketModal(false);
      setNewBucketName("");
      setNewBucketDesc("");
      setCurrentFolderId(null);
      setSearchQuery("");
      notify(`Bucket "${data.bucket.name}" berhasil dibuat.`);
      await fetchBuckets(data.bucket.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal membuat bucket", "error");
    }
  };

  const handleDeleteBucket = async () => {
    if (!selectedBucket) return;
    const ok = window.confirm(
      `Hapus bucket "${selectedBucket.name}" beserta seluruh folder dan file di dalamnya?`
    );
    if (!ok) return;

    try {
      const res = await fetch(`/api/buckets/${selectedBucket.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus bucket");
      setCurrentFolderId(null);
      notify(data.message || "Bucket berhasil dihapus.");
      await fetchBuckets();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus bucket", "error");
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBucketId) return;

    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bucketId: selectedBucketId,
          parentId: currentFolderId,
          name: newFolderName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat folder");

      setShowFolderModal(false);
      setNewFolderName("");
      notify(`Folder "${data.folder.name}" berhasil dibuat.`);
      await fetchBuckets(selectedBucketId);
      await fetchItems();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal membuat folder", "error");
    }
  };

  const handleDeleteFolder = async (folder: FolderItem) => {
    const ok = window.confirm(
      `Hapus folder "${folder.name}" beserta semua subfolder dan file di dalamnya?`
    );
    if (!ok) return;

    try {
      const res = await fetch(`/api/folders/${folder.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus folder");
      notify(data.message || "Folder dihapus.");
      await fetchBuckets(selectedBucketId);
      await fetchItems();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus folder", "error");
    }
  };

  const uploadFiles = async (fileList: FileList | File[]) => {
    if (!selectedBucketId) {
      notify("Pilih bucket terlebih dahulu sebelum mengunggah file.", "error");
      return;
    }
    const items = Array.from(fileList);
    if (items.length === 0) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("bucketId", selectedBucketId);
      if (currentFolderId) formData.append("folderId", currentFolderId);
      for (const file of items) {
        formData.append("files", file);
      }

      const res = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengunggah file");

      const okCount = data.uploaded?.length ?? 0;
      const errMsgs: string[] = data.errors || [];
      if (okCount > 0 && errMsgs.length === 0) {
        notify(`${okCount} file berhasil diunggah.`);
      } else if (okCount > 0 && errMsgs.length > 0) {
        notify(`${okCount} file terunggah. Catatan: ${errMsgs.join(" ")}`, "info");
      }

      await fetchBuckets(selectedBucketId);
      await fetchItems();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mengunggah file", "error");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteFile = async (file: FileItem) => {
    const ok = window.confirm(`Hapus file "${file.name}"?`);
    if (!ok) return;

    try {
      const res = await fetch(`/api/files/${file.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus file");
      notify(data.message || "File dihapus.");
      await fetchBuckets(selectedBucketId);
      await fetchItems();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus file", "error");
    }
  };

  const activePathLabel = selectedBucket
    ? `${selectedBucket.name}/${breadcrumbs.map((b) => b.name).join("/")}${breadcrumbs.length ? "/" : ""}`
    : "";

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f6f8fa]">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
            toast.type === "error"
              ? "bg-rose-600 text-white border-rose-700"
              : toast.type === "info"
              ? "bg-sky-600 text-white border-sky-700"
              : "bg-emerald-600 text-white border-emerald-700"
          }`}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="opacity-80 hover:opacity-100"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Sidebar Kiri */}
      <aside className="w-full lg:w-72 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
        <div>
          <div className="p-4 border-b border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-8 w-8 rounded-lg bg-sky-600 text-white flex items-center justify-center">
                <Database className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-900 leading-tight">
                  Bucket Storage
                </h1>
                <p className="text-[11px] text-slate-500">Cloud Akademik Institusi</p>
              </div>
            </div>

            <button
              onClick={() => setShowBucketModal(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold py-2 px-3 transition"
            >
              <Plus className="h-4 w-4" />
              Buat bucket
            </button>
          </div>

          <div className="p-2.5 space-y-1 max-h-[55vh] lg:max-h-[calc(100vh-200px)] overflow-y-auto">
            {loadingBuckets ? (
              <p className="text-xs text-slate-500 px-3 py-4">Memuat daftar bucket...</p>
            ) : buckets.length === 0 ? (
              <div className="px-3 py-4 text-center space-y-3">
                <p className="text-xs text-slate-500">Belum ada bucket di database.</p>
                <button
                  onClick={handleSeedDefaults}
                  disabled={seeding}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold py-2 px-3 transition disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {seeding ? "Menyiapkan..." : "Muat 5 Bucket Wajib UAS"}
                </button>
              </div>
            ) : (
              buckets.map((bucket) => {
                const active = bucket.id === selectedBucketId;
                return (
                  <button
                    key={bucket.id}
                    onClick={() => handleSelectBucket(bucket.id)}
                    className={`w-full flex items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition ${
                      active
                        ? "bg-sky-100 text-sky-800 font-semibold"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{bucket.name}</div>
                      {bucket.description && (
                        <div className="text-[11px] font-normal text-slate-500 truncate">
                          {bucket.description}
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                        active ? "bg-sky-200 text-sky-900" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {bucket.fileCount}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="p-3.5 border-t border-slate-200 bg-slate-50/70 space-y-2">
          <p className="text-xs text-slate-600">
            Total terpakai:{" "}
            <span className="font-semibold text-slate-900">{formatBytes(totalBytes)}</span> di{" "}
            <span className="font-semibold text-slate-900">{buckets.length} bucket</span>
          </p>
          {buckets.length > 0 && buckets.length < 5 && (
            <button
              onClick={handleSeedDefaults}
              disabled={seeding}
              className="text-[11px] text-sky-700 hover:underline font-medium"
            >
              + Lengkapi 5 bucket wajib UAS
            </button>
          )}
        </div>
      </aside>

      {/* Area Konten Utama */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header Bar */}
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Judul & Breadcrumb */}
          <div className="flex items-center flex-wrap gap-1 text-sm min-w-0">
            {selectedBucket ? (
              <>
                <button
                  onClick={() => {
                    setCurrentFolderId(null);
                    setSearchQuery("");
                  }}
                  className="font-bold text-sky-700 hover:underline truncate"
                >
                  {selectedBucket.name}
                </button>
                {breadcrumbs.map((crumb) => (
                  <span key={crumb.id} className="inline-flex items-center gap-1">
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                    <button
                      onClick={() => {
                        setCurrentFolderId(crumb.id);
                        setSearchQuery("");
                      }}
                      className="font-semibold text-slate-700 hover:text-sky-700 hover:underline"
                    >
                      {crumb.name}
                    </button>
                  </span>
                ))}
              </>
            ) : (
              <span className="font-semibold text-slate-500">Pilih atau buat bucket</span>
            )}
          </div>

          {/* Search & Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-md border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-sky-500">
              <Search className="h-4 w-4 text-slate-400 ml-2.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama..."
                className="px-2 py-1.5 text-sm outline-none w-36 sm:w-44"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="px-1.5 text-slate-400 hover:text-slate-700"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <select
                value={searchScope}
                onChange={(e) => setSearchScope(e.target.value as "bucket" | "all")}
                className="border-l border-slate-200 bg-slate-50 text-xs text-slate-600 px-2 py-2 outline-none"
                title="Cakupan pencarian"
              >
                <option value="bucket">Bucket ini</option>
                <option value="all">Semua</option>
              </select>
            </div>

            <button
              onClick={() => setShowFolderModal(true)}
              disabled={!selectedBucket}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium px-3 py-1.5 transition disabled:opacity-50"
            >
              <FolderPlus className="h-4 w-4" />
              Folder baru
            </button>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
              onChange={(e) => e.target.files && uploadFiles(e.target.files)}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={!selectedBucket || uploading}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium px-3 py-1.5 transition disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {uploading ? "Mengunggah..." : "Unggah file"}
            </button>

            <button
              onClick={handleDeleteBucket}
              disabled={!selectedBucket}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-medium px-3 py-1.5 transition disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Hapus bucket
            </button>
          </div>
        </header>

        {/* Body Area */}
        <section className="flex-1 p-4 lg:p-6 space-y-4">
          {!selectedBucket && !searchMode ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
              <Database className="h-10 w-10 text-slate-300 mx-auto" />
              <h2 className="text-base font-semibold text-slate-800">
                Selamat datang di Cloud Bucket Storage
              </h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Klik tombol di bawah untuk langsung membuat 5 bucket wajib UAS
                (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded">bucket-akademik</code>,{" "}
                <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">bucket-dosen</code>,{" "}
                <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">bucket-materi</code>,{" "}
                <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">bucket-administrasi</code>,{" "}
                <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">bucket-arsip</code>) beserta struktur folder awalnya.
              </p>
              <button
                onClick={handleSeedDefaults}
                disabled={seeding}
                className="inline-flex items-center gap-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold px-4 py-2 transition disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {seeding ? "Menyiapkan 5 bucket..." : "Muat 5 Bucket Wajib UAS"}
              </button>
            </div>
          ) : (
            <>
              {/* Dropzone Drag & Drop */}
              {selectedBucket && !searchMode && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files?.length) {
                      uploadFiles(e.dataTransfer.files);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-lg border-2 border-dashed px-4 py-5 text-center transition ${
                    isDragging
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                      : "border-slate-300 bg-slate-50/80 hover:border-sky-400 hover:bg-sky-50/40 text-slate-600"
                  }`}
                >
                  <p className="text-sm font-medium">
                    {uploading
                      ? "Sedang mengunggah file ke cloud..."
                      : `Seret file ke sini untuk mengunggah ke ${activePathLabel}`}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Format didukung: PDF, DOCX, XLSX, JPG (maks. 4 MB per file)
                  </p>
                </div>
              )}

              {/* Banner Info Mode Pencarian */}
              {searchMode && (
                <div className="flex items-center justify-between rounded-lg bg-sky-50 border border-sky-200 px-4 py-2.5 text-sm text-sky-900">
                  <span>
                    Hasil pencarian untuk <strong>&quot;{searchQuery.trim()}&quot;</strong> (
                    {searchScope === "all" ? "Semua bucket" : selectedBucket?.name}):{" "}
                    <strong>{folders.length}</strong> folder, <strong>{files.length}</strong> file
                  </span>
                  <button
                    onClick={() => setSearchQuery("")}
                    className="text-xs font-semibold text-sky-700 hover:underline"
                  >
                    Reset pencarian
                  </button>
                </div>
              )}

              {/* Daftar Folder & File */}
              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                {loadingItems ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Memuat isi penyimpanan...
                  </div>
                ) : folders.length === 0 && files.length === 0 ? (
                  <div className="p-12 text-center space-y-1.5">
                    <p className="text-sm text-slate-500">
                      {searchMode
                        ? "Tidak ada folder atau file yang cocok dengan kata kunci."
                        : "Folder ini kosong. Unggah file atau buat folder baru."}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {/* Header Tabel Desktop */}
                    <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-4 py-2.5 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <div className="col-span-6">Nama</div>
                      <div className="col-span-2">Ukuran</div>
                      <div className="col-span-2">Diperbarui</div>
                      <div className="col-span-2 text-right">Aksi</div>
                    </div>

                    {/* Baris Folder */}
                    {folders.map((folder) => (
                      <div
                        key={folder.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 px-4 py-3 items-center hover:bg-slate-50 transition"
                      >
                        <div className="sm:col-span-6 flex items-center gap-3 min-w-0">
                          <Folder className="h-5 w-5 text-sky-600 fill-sky-100 shrink-0" />
                          <div className="min-w-0">
                            <button
                              onClick={() => {
                                setSelectedBucketId(folder.bucketId);
                                setCurrentFolderId(folder.id);
                                setSearchQuery("");
                              }}
                              className="text-sm font-medium text-slate-900 hover:text-sky-700 hover:underline truncate block text-left"
                            >
                              {folder.name}
                            </button>
                            <p className="text-[11px] text-slate-400">
                              {folder.subfolderCount > 0 && `${folder.subfolderCount} subfolder • `}
                              {folder.fileCount} file
                              {searchMode && folder.bucketName ? ` • ${folder.bucketName}` : ""}
                            </p>
                          </div>
                        </div>
                        <div className="sm:col-span-2 text-xs text-slate-400">—</div>
                        <div className="sm:col-span-2 text-xs text-slate-500">
                          {formatDate(folder.createdAt)}
                        </div>
                        <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleDeleteFolder(folder)}
                            className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                            title="Hapus folder"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* Baris File */}
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 px-4 py-3 items-center hover:bg-slate-50 transition"
                      >
                        <div className="sm:col-span-6 flex items-center gap-3 min-w-0">
                          <div className="shrink-0">{getFileIcon(file.extension)}</div>
                          <div className="min-w-0">
                            <a
                              href={`/api/files/${file.id}/download`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium text-slate-900 hover:text-sky-700 hover:underline truncate block"
                            >
                              {file.name}
                            </a>
                            <p className="text-[11px] text-slate-400">
                              {file.extension.toUpperCase()}
                              {searchMode
                                ? ` • ${file.bucketName}${file.folderName ? `/${file.folderName}` : ""}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <div className="sm:col-span-2 text-xs text-slate-600">
                          {formatBytes(file.sizeBytes)}
                        </div>
                        <div className="sm:col-span-2 text-xs text-slate-500">
                          {formatDate(file.createdAt)}
                        </div>
                        <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                          <a
                            href={`/api/files/${file.id}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded hover:bg-sky-50 text-slate-500 hover:text-sky-700 transition"
                            title="Buka / Unduh file"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                          <button
                            onClick={() => handleDeleteFile(file)}
                            className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                            title="Hapus file"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Modal Buat Bucket */}
      {showBucketModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleCreateBucket}
            className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Buat Bucket Baru</h2>
              <button
                type="button"
                onClick={() => setShowBucketModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Bucket
                </label>
                <input
                  type="text"
                  required
                  value={newBucketName}
                  onChange={(e) => setNewBucketName(e.target.value)}
                  placeholder="contoh: bucket-akademik"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Otomatis diubah ke huruf kecil & tanda hubung (slug).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fungsi / Deskripsi (opsional)
                </label>
                <input
                  type="text"
                  value={newBucketDesc}
                  onChange={(e) => setNewBucketDesc(e.target.value)}
                  placeholder="contoh: Penyimpanan data mahasiswa"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBucketModal(false)}
                className="rounded-md border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-md bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-sm font-semibold text-white"
              >
                Simpan Bucket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Buat Folder */}
      {showFolderModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleCreateFolder}
            className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Buat Folder Baru</h2>
              <button
                type="button"
                onClick={() => setShowFolderModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lokasi: <span className="text-sky-700">{activePathLabel}</span>
              </label>
              <input
                type="text"
                required
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="contoh: Data_Mahasiswa"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFolderModal(false)}
                className="rounded-md border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-md bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-sm font-semibold text-white"
              >
                Buat Folder
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
