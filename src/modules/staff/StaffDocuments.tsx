import { useMemo, useRef, useState } from "react";
import {
  Upload,
  X,
  Eye,
  RefreshCw,
  Download,
  Trash2,
  FileText,
  FileImage,
  File,
  FileCheck,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import type { Staff } from "./staff.types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
type DocumentCategory = "IDENTITY_KYC" | "MEDICAL_LICENSE" | "QUALIFICATION" | "CONTRACTS";

type StaffDocument = {
  id: string;
  name: string;
  category: DocumentCategory;
  file: File | null;
  previewUrl: string;
  fileType: string;
  size: number;
  uploadedAt: string;
  isSample?: boolean;
};

type StaffDocumentsProps = {
  staff: Staff;
  onClose: () => void;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "pdf", "doc", "docx"];

const CATEGORIES: { value: DocumentCategory; label: string; shortLabel: string }[] = [
  { value: "IDENTITY_KYC", label: "Identity & KYC", shortLabel: "KYC / ID" },
  { value: "MEDICAL_LICENSE", label: "Medical License", shortLabel: "Medical License" },
  { value: "QUALIFICATION", label: "Qualification", shortLabel: "Qualification" },
  { value: "CONTRACTS", label: "Contracts", shortLabel: "Employment" },
];

const sampleImage = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="210" viewBox="0 0 320 210">
  <rect width="320" height="210" rx="14" fill="#e8f0f5"/>
  <rect x="28" y="25" width="264" height="160" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
  <rect x="28" y="25" width="264" height="28" rx="8" fill="#166534"/>
  <text x="160" y="44" font-size="13" text-anchor="middle" fill="white" font-family="Arial">IDENTITY CARD</text>
  <rect x="45" y="70" width="66" height="82" rx="5" fill="#dbeafe"/>
  <circle cx="78" cy="98" r="17" fill="#94a3b8"/>
  <path d="M50 145 Q78 110 106 145" fill="#94a3b8"/>
  <rect x="128" y="75" width="135" height="9" rx="4" fill="#64748b"/>
  <rect x="128" y="98" width="110" height="7" rx="3" fill="#cbd5e1"/>
  <rect x="128" y="117" width="120" height="7" rx="3" fill="#cbd5e1"/>
  <rect x="128" y="136" width="90" height="7" rx="3" fill="#cbd5e1"/>
  <text x="160" y="173" font-size="9" text-anchor="middle" fill="#64748b" font-family="Arial">SAMPLE PREVIEW</text>
</svg>
`)}`;

const createSampleDocuments = (): StaffDocument[] => [
  {
    id: "sample-1",
    name: "Aadhaar_Card_Front.jpg",
    category: "IDENTITY_KYC",
    file: null,
    previewUrl: sampleImage,
    fileType: "jpg",
    size: 1.4 * 1024 * 1024,
    uploadedAt: "2026-12-05",
    isSample: true,
  },
  {
    id: "sample-2",
    name: "Medical_Council_Reg.pdf",
    category: "MEDICAL_LICENSE",
    file: null,
    previewUrl: "",
    fileType: "pdf",
    size: 820 * 1024,
    uploadedAt: "2026-12-05",
    isSample: true,
  },
  {
    id: "sample-3",
    name: "Offer_Letter_Signed.docx",
    category: "CONTRACTS",
    file: null,
    previewUrl: "",
    fileType: "docx",
    size: 410 * 1024,
    uploadedAt: "2026-12-01",
    isSample: true,
  },
  {
    id: "sample-4",
    name: "Degree_Certificate.png",
    category: "QUALIFICATION",
    file: null,
    previewUrl: sampleImage,
    fileType: "png",
    size: 2.1 * 1024 * 1024,
    uploadedAt: "2026-12-01",
    isSample: true,
  },
];

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (value: string): string =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const getExtension = (name: string): string => name.split(".").pop()?.toLowerCase() || "";

const isImage = (type: string): boolean => ["jpg", "jpeg", "png", "webp"].includes(type);

const getCategoryLabel = (category: DocumentCategory): string =>
  CATEGORIES.find((item) => item.value === category)?.shortLabel ?? "Document";

const getCategoryStyle = (category: DocumentCategory): string => {
  switch (category) {
    case "IDENTITY_KYC":
      return "border-teal-200 bg-teal-50 text-teal-800";
    case "MEDICAL_LICENSE":
      return "border-orange-200 bg-orange-50 text-orange-800";
    case "QUALIFICATION":
      return "border-indigo-200 bg-indigo-50 text-indigo-800";
    case "CONTRACTS":
      return "border-sky-200 bg-sky-50 text-sky-800";
  }
};

export function StaffDocuments({ staff, onClose }: StaffDocumentsProps) {
  const [documents, setDocuments] = useState<StaffDocument[]>(createSampleDocuments);
  const [activeCategory, setActiveCategory] = useState<DocumentCategory | "ALL">("ALL");
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>("IDENTITY_KYC");
  const [previewDocument, setPreviewDocument] = useState<StaffDocument | null>(null);
  const [replaceDocumentId, setReplaceDocumentId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const filteredDocuments = useMemo(
    () =>
      activeCategory === "ALL"
        ? documents
        : documents.filter((document) => document.category === activeCategory),
    [documents, activeCategory],
  );

  const getCount = (category: DocumentCategory | "ALL") =>
    category === "ALL"
      ? documents.length
      : documents.filter((document) => document.category === category).length;

  const validateFile = (file: File): boolean => {
    const extension = getExtension(file.name);

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      toast.error("Only PDF, DOC, DOCX, JPG, PNG and WEBP files are allowed.");
      return false;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size cannot exceed 10 MB.");
      return false;
    }

    if (file.size === 0) {
      toast.error("The selected file is empty.");
      return false;
    }

    return true;
  };

  const addFiles = (files: FileList | File[]) => {
    const fileArray = Array.from(files);

    if (fileArray.length === 0) return;

    const newDocuments: StaffDocument[] = [];

    fileArray.forEach((file) => {
      if (!validateFile(file)) return;

      const extension = getExtension(file.name);

      newDocuments.push({
        id: crypto.randomUUID(),
        name: file.name,
        category: uploadCategory,
        file,
        previewUrl: isImage(extension) || extension === "pdf" ? URL.createObjectURL(file) : "",
        fileType: extension,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      });
    });

    if (newDocuments.length > 0) {
      setDocuments((previous) => [...newDocuments, ...previous]);
      toast.success(
        `${newDocuments.length} document${newDocuments.length > 1 ? "s" : ""} added to this preview.`,
      );
    }
  };

  const handleReplace = (file: File) => {
    if (!replaceDocumentId || !validateFile(file)) return;

    const extension = getExtension(file.name);
    const newUrl = isImage(extension) || extension === "pdf" ? URL.createObjectURL(file) : "";

    setDocuments((previous) =>
      previous.map((document) => {
        if (document.id !== replaceDocumentId) return document;

        if (document.file && document.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(document.previewUrl);
        }

        return {
          ...document,
          name: file.name,
          file,
          previewUrl: newUrl,
          fileType: extension,
          size: file.size,
          uploadedAt: new Date().toISOString(),
          isSample: false,
        };
      }),
    );

    setPreviewDocument(null);
    setReplaceDocumentId(null);
    toast.success("Document replaced in this preview.");
  };

  const handleDelete = (document: StaffDocument) => {
    setDeleteTarget(document);
  };
  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      if (deleteTarget.file && deleteTarget.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(deleteTarget.previewUrl);
      }

      setDocuments((previous) => previous.filter((item) => item.id !== deleteTarget.id));

      if (previewDocument?.id === deleteTarget.id) {
        setPreviewDocument(null);
      }

      toast.success("Document removed successfully.");

      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };
  const handleDownload = (document: StaffDocument) => {
    if (!document.file) {
      toast.info("This is sample data. Upload a real file to test downloading.");
      return;
    }

    const url = URL.createObjectURL(document.file);
    const anchor = window.document.createElement("a");

    anchor.href = url;
    anchor.download = document.name;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  };

  const handleReplaceClick = (documentId: string) => {
    setReplaceDocumentId(documentId);
    replaceInputRef.current?.click();
  };

  const fullName =
    staff.displayName ||
    [staff.firstName, staff.middleName, staff.lastName].filter(Boolean).join(" ");

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-2 sm:p-4">
      <div className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
        {/* HEADER */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold sm:text-xl">
              Staff Documents — {fullName} ({staff.employeeId})
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Static frontend preview · Documents are not saved to the server
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" onClick={() => uploadInputRef.current?.click()} size="sm">
              <Upload className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Upload Document</span>
              <span className="sm:hidden">Upload</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close documents"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <input
          ref={uploadInputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <input
          ref={replaceInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) handleReplace(file);
            event.target.value = "";
          }}
        />

        {/* CATEGORY FILTERS */}
        <div className="shrink-0 overflow-x-auto border-b px-4 sm:px-6">
          <div className="flex min-w-max items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveCategory("ALL")}
              className={`border-b-2 px-1 py-4 text-sm font-medium ${
                activeCategory === "ALL"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              All ({getCount("ALL")})
            </button>

            {CATEGORIES.map((category) => (
              <button
                key={category.value}
                type="button"
                onClick={() => setActiveCategory(category.value)}
                className={`border-b-2 px-1 py-4 text-sm font-medium ${
                  activeCategory === category.value
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {category.label} ({getCount(category.value)})
              </button>
            ))}
          </div>
        </div>

        {/* DOCUMENT LIST */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {filteredDocuments.length === 0 ? (
            <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed text-center">
              <FileText className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="font-medium">No documents in this category</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Upload a document to get started.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredDocuments.map((document) => (
                <div
                  key={document.id}
                  className="flex min-w-0 gap-4 rounded-xl border bg-card p-3 shadow-sm transition-shadow hover:shadow-md sm:p-4"
                >
                  {/* FILE THUMBNAIL */}
                  <div className="flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted sm:h-36 sm:w-32">
                    {isImage(document.fileType) ? (
                      <img
                        src={document.previewUrl}
                        alt={document.name}
                        className="h-full w-full object-cover"
                      />
                    ) : document.fileType === "pdf" ? (
                      <div className="flex flex-col items-center gap-2 text-red-600">
                        <FileText className="h-14 w-14 sm:h-16 sm:w-16" />
                        <span className="rounded bg-red-600 px-3 py-1 text-xs font-bold text-white">
                          PDF
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-blue-600">
                        <File className="h-14 w-14 sm:h-16 sm:w-16" />
                        <span className="rounded bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                          DOC
                        </span>
                      </div>
                    )}
                  </div>

                  {/* FILE INFORMATION */}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium ${getCategoryStyle(document.category)}`}
                      >
                        {getCategoryLabel(document.category)}
                      </span>

                      {document.category === "MEDICAL_LICENSE" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
                          <ShieldCheck className="h-3 w-3" />
                          Sample
                        </span>
                      )}
                    </div>

                    <p
                      className="truncate text-sm font-semibold sm:text-base"
                      title={document.name}
                    >
                      {document.name}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatFileSize(document.size)} · Uploaded {formatDate(document.uploadedAt)}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9"
                        onClick={() => setPreviewDocument(document)}
                      >
                        <Eye className="mr-1.5 h-4 w-4" />
                        View
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9"
                        onClick={() => handleReplaceClick(document.id)}
                      >
                        <RefreshCw className="mr-1.5 h-4 w-4" />
                        Replace
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        title="Download"
                        aria-label={`Download ${document.name}`}
                        onClick={() => handleDownload(document)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 text-destructive hover:text-destructive"
                        title="Delete"
                        aria-label={`Delete ${document.name}`}
                        onClick={() => handleDelete(document)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* UPLOAD AREA */}
          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
            className="mt-6 rounded-xl border border-dashed bg-muted/20 p-5 sm:p-7"
          >
            <div className="flex flex-col items-center justify-center gap-3 text-center">
              <Upload className="h-7 w-7 text-muted-foreground" />

              <div>
                <p className="text-sm font-medium">Drag & drop documents here</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  PDF, DOC/DOCX, JPG, PNG or WEBP · Maximum 10 MB per file
                </p>
              </div>

              <div className="flex flex-col items-center gap-2 sm:flex-row">
                <select
                  value={uploadCategory}
                  onChange={(event) => setUploadCategory(event.target.value as DocumentCategory)}
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                  aria-label="Document category for upload"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => uploadInputRef.current?.click()}
                >
                  Browse Files
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-muted/20 px-4 py-3 sm:px-6">
          <p className="text-xs text-muted-foreground">
            {documents.length} document(s) · Static preview only
          </p>
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      {/* DOCUMENT VIEWER */}
      {previewDocument && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-3 sm:p-6">
          <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-background shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b p-3 sm:px-5">
              <p className="min-w-0 truncate font-semibold" title={previewDocument.name}>
                {previewDocument.name}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setPreviewDocument(null)}
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="min-h-0 flex-1 overflow-auto bg-muted/30 p-3 sm:p-5">
              {isImage(previewDocument.fileType) ? (
                <img
                  src={previewDocument.previewUrl}
                  alt={previewDocument.name}
                  className="mx-auto max-h-[75vh] max-w-full rounded-lg object-contain"
                />
              ) : previewDocument.fileType === "pdf" && !previewDocument.isSample ? (
                <iframe
                  title={previewDocument.name}
                  src={previewDocument.previewUrl}
                  className="h-[75vh] w-full rounded-lg border bg-white"
                />
              ) : previewDocument.isSample ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
                  <FileCheck className="h-16 w-16 text-muted-foreground" />
                  <p className="font-medium">Sample document preview</p>
                  <p className="max-w-md text-sm text-muted-foreground">
                    This is demonstration data. Upload a real PDF or image to test the in-app
                    preview.
                  </p>
                </div>
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
                  <AlertTriangle className="h-12 w-12 text-amber-600" />
                  <p className="font-medium">Preview is not available for this file type.</p>
                  <p className="text-sm text-muted-foreground">
                    Word documents can be downloaded for viewing.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDownload(previewDocument)}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download Document
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* DOCUMENT DELETE CONFIRMATION */}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setDeleteTarget(null);
          }
        }}
        title="Delete Document"
        description={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.name}"? This action cannot be undone.`
            : "Are you sure you want to remove this document?"
        }
        confirmText="Delete Document"
        cancelText="Cancel"
        destructive
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
