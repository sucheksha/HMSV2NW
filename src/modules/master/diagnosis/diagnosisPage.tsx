import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ChevronDown,
  Download,
  Edit,
  Eye,
  FileText,
  Filter,
  Plus,
  Printer,
  Search,
  Stethoscope,
  Trash2,
  Loader2,
  X,
  FileDown,
} from "lucide-react";
import { toast } from "sonner";
import { PageContainer } from "@/components/common/PageContainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { DataTableSkeleton } from "@/components/common/DataTable/DataTableSkeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  SearchableSelect,
  type SearchableOption,
} from "@/components/common/forms/SearchableSelect";

import { FORM_TEXT_DISPLAY } from "@/components/common/forms/form.styles";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import * as XLSX from "xlsx";
import {
  DataTable,
  DataTablePageSize,
  DataTablePagination,
  type DataTableColumn,
} from "@/components/common/DataTable";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { KpiCard } from "@/components/common/KpiCard/KpiCard";
import { SearchInput } from "@/components/common/SearchInput";
import {
  deleteDiagnosis,
  getDiagnoses,
  getDiagnosisById,
  updateDiagnosis,
} from "./diagnosis.service";
import { downloadTablePDF } from "@/components/common/pdfExport";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import type { Diagnosis, DiagnosisStatus } from "./diagnosis.types";
import { FormDialog } from "@/components/common/FormDialog";
import { DiagnosisForm } from "./DiagnosisForm";
import { RefreshButton } from "@/components/common/RefreshButton";
const getApiErrorMessage = (error: unknown): string => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
            errors?: string[];
          };
        };
      }
    ).response;

    if (response?.data?.message) {
      return response.data.message;
    }

    if (response?.data?.errors?.length) {
      return response.data.errors.join(", ");
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
};

const formatDate = (dateValue?: string | null): string => {
  if (!dateValue) {
    return "-";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

function StatusBadge({ status }: { status: DiagnosisStatus }) {
  const isActive = status === "ACTIVE";

  return (
    <Badge
      variant="outline"
      className={
        isActive
          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
          : "border-rose-300 bg-rose-50 text-rose-700"
      }
    >
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );
}

function DetailItem({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>

      <p className="min-w-0 max-w-full break-all text-sm font-medium">
        {value === null || value === undefined || value === "" ? "-" : value}
      </p>
    </div>
  );
}

export default function DiagnosisPage() {
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [filterOpen, setFilterOpen] = useState(false);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingDiagnosis, setEditingDiagnosis] = useState<Diagnosis | null>(null);

  const [selectedDiagnosisIds, setSelectedDiagnosisIds] = useState<string[]>([]);

  const [selectedDiagnosis, setSelectedDiagnosis] = useState<Diagnosis | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusChanging, setStatusChanging] = useState(false);
  const [statusDiagnosis, setStatusDiagnosis] = useState<Diagnosis | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Diagnosis | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [deleteMode, setDeleteMode] = useState<"SINGLE" | "BULK">("SINGLE");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const formRef = useRef<HTMLDivElement | null>(null);

  const loadDiagnoses = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await getDiagnoses();

      setDiagnoses(data);
      setSelectedDiagnosisIds([]);
    } catch (error) {
      const message = getApiErrorMessage(error);

      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDiagnoses();
  }, []);

  const categories = useMemo(() => {
    return Array.from(
      new Set(
        diagnoses
          .map((diagnosis) => diagnosis.diagnosisCategory)
          .filter((category): category is string => Boolean(category && category.trim())),
      ),
    ).sort((a, b) => a.localeCompare(b));
  }, [diagnoses]);

  const types = useMemo(() => {
    return Array.from(
      new Set(
        diagnoses
          .map((diagnosis) => diagnosis.diagnosisType)
          .filter((type): type is string => Boolean(type && type.trim())),
      ),
    ).sort((a, b) => a.localeCompare(b));
  }, [diagnoses]);
  const categoryOptions: SearchableOption[] = useMemo(
    () => [
      { value: "ALL", label: "All Categories" },
      ...categories.map((category) => ({
        value: category,
        label: category,
      })),
    ],
    [categories],
  );

  const typeOptions: SearchableOption[] = useMemo(
    () => [
      { value: "ALL", label: "All Types" },
      ...types.map((type) => ({
        value: type,
        label: type,
      })),
    ],
    [types],
  );

  const statusOptions: SearchableOption[] = [
    { value: "ALL", label: "All Status" },
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
  ];
  const filteredDiagnoses = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return diagnoses.filter((diagnosis) => {
      const matchesSearch =
        !searchValue ||
        diagnosis.diagnosisName.toLowerCase().includes(searchValue) ||
        diagnosis.diagnosisCode.toLowerCase().includes(searchValue) ||
        (diagnosis.icdCode ?? "").toLowerCase().includes(searchValue) ||
        (diagnosis.shortName ?? "").toLowerCase().includes(searchValue);

      const matchesStatus = statusFilter === "ALL" || diagnosis.status === statusFilter;

      const matchesCategory =
        categoryFilter === "ALL" || diagnosis.diagnosisCategory === categoryFilter;

      const matchesType = typeFilter === "ALL" || diagnosis.diagnosisType === typeFilter;

      const diagnosisDate = new Date(diagnosis.createdAt);

      const matchesFromDate = !fromDate || diagnosisDate >= new Date(`${fromDate}T00:00:00`);

      const matchesToDate = !toDate || diagnosisDate <= new Date(`${toDate}T23:59:59`);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesCategory &&
        matchesType &&
        matchesFromDate &&
        matchesToDate
      );
    });
  }, [diagnoses, search, statusFilter, categoryFilter, typeFilter, fromDate, toDate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, categoryFilter, typeFilter, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filteredDiagnoses.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedDiagnoses = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return filteredDiagnoses.slice(startIndex, startIndex + pageSize);
  }, [filteredDiagnoses, currentPage, pageSize]);

  const totalDiagnoses = diagnoses.length;

  const activeDiagnoses = diagnoses.filter((diagnosis) => diagnosis.status === "ACTIVE").length;

  const inactiveDiagnoses = diagnoses.filter((diagnosis) => diagnosis.status === "INACTIVE").length;

  const icdMappedDiagnoses = diagnoses.filter((diagnosis) => Boolean(diagnosis.icdCode)).length;

  const allCurrentPageSelected =
    paginatedDiagnoses.length > 0 &&
    paginatedDiagnoses.every((diagnosis) => selectedDiagnosisIds.includes(diagnosis._id));

  const hasActiveFilters =
    statusFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    typeFilter !== "ALL" ||
    Boolean(fromDate) ||
    Boolean(toDate);

  /*
   * Clears every filter and closes the filter panel.
   *
   * Search is intentionally NOT cleared here because search has
   * its own X button.
   */
  const closeAndClearFilters = () => {
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setTypeFilter("ALL");
    setFromDate("");
    setToDate("");
    setFilterOpen(false);
  };

  const clearSearch = () => {
    setSearch("");
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const currentIds = paginatedDiagnoses.map((diagnosis) => diagnosis._id);

      setSelectedDiagnosisIds((previous) => Array.from(new Set([...previous, ...currentIds])));
    } else {
      const currentIds = new Set(paginatedDiagnoses.map((diagnosis) => diagnosis._id));

      setSelectedDiagnosisIds((previous) => previous.filter((id) => !currentIds.has(id)));
    }
  };

  const handleSelectRow = (diagnosisId: string, checked: boolean) => {
    if (checked) {
      setSelectedDiagnosisIds((previous) =>
        previous.includes(diagnosisId) ? previous : [...previous, diagnosisId],
      );
    } else {
      setSelectedDiagnosisIds((previous) => previous.filter((id) => id !== diagnosisId));
    }
  };

  const handleView = async (diagnosisId: string) => {
    setDetailsDialogOpen(true);
    setDetailsLoading(true);
    setSelectedDiagnosis(null);

    try {
      const diagnosis = await getDiagnosisById(diagnosisId);

      setSelectedDiagnosis(diagnosis);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      setDetailsDialogOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleEdit = (diagnosis: Diagnosis) => {
    setEditingDiagnosis(diagnosis);
    setFormOpen(true);

    window.setTimeout(() => {
      formRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  const handleAdd = () => {
    setEditingDiagnosis(null);
    setFormOpen(true);

    window.setTimeout(() => {
      formRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  const handleFormSuccess = async () => {
    setFormOpen(false);
    setEditingDiagnosis(null);

    await loadDiagnoses();
  };

  const handleFormCancel = () => {
    setFormOpen(false);
    setEditingDiagnosis(null);
  };

  const openStatusDialog = (diagnosis: Diagnosis) => {
    setStatusDiagnosis(diagnosis);
    setStatusDialogOpen(true);
  };

  const handleStatusChange = async () => {
    if (!statusDiagnosis) {
      return;
    }

    setStatusChanging(true);

    const newStatus: DiagnosisStatus = statusDiagnosis.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    try {
      await updateDiagnosis(statusDiagnosis._id, {
        status: newStatus,
      });

      toast.success(
        `Diagnosis ${newStatus === "ACTIVE" ? "activated" : "deactivated"} successfully.`,
      );

      setStatusDialogOpen(false);
      setStatusDiagnosis(null);

      await loadDiagnoses();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setStatusChanging(false);
    }
  };

  const openDeleteDialog = (diagnosis: Diagnosis) => {
    setDeleteTarget(diagnosis);
    setDeleteMode("SINGLE");
    setDeleteDialogOpen(true);
  };

  const openBulkDeleteDialog = () => {
    if (selectedDiagnosisIds.length === 0) {
      return;
    }

    setDeleteTarget(null);
    setDeleteMode("BULK");
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);

    try {
      await deleteDiagnosis(deleteTarget._id);

      toast.success("Diagnosis deleted successfully.");

      setDeleteDialogOpen(false);
      setDeleteTarget(null);

      await loadDiagnoses();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedDiagnosisIds.length === 0) {
      return;
    }

    setDeleting(true);

    try {
      await Promise.all(selectedDiagnosisIds.map((id) => deleteDiagnosis(id)));

      toast.success(
        `${selectedDiagnosisIds.length} diagnosis ${
          selectedDiagnosisIds.length === 1 ? "record" : "records"
        } deleted successfully.`,
      );

      setSelectedDiagnosisIds([]);
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
      await loadDiagnoses();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };
  const exportExcel = () => {
    if (filteredDiagnoses.length === 0) {
      toast.error("There are no diagnosis records to export.");
      return;
    }

    const rows = filteredDiagnoses.map((diagnosis) => ({
      "Diagnosis Name": diagnosis.diagnosisName,
      "Diagnosis Code": diagnosis.diagnosisCode,
      "ICD Code": diagnosis.icdCode ?? "",
      Category: diagnosis.diagnosisCategory ?? "",
      Type: diagnosis.diagnosisType ?? "",
      "Short Name": diagnosis.shortName ?? "",
      Status: diagnosis.status,
      "Created Date": formatDate(diagnosis.createdAt),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Diagnoses");

    worksheet["!cols"] = [
      { wch: 28 },
      { wch: 18 },
      { wch: 16 },
      { wch: 20 },
      { wch: 20 },
      { wch: 18 },
      { wch: 12 },
      { wch: 18 },
    ];

    XLSX.writeFile(workbook, "diagnosis-report.xlsx");

    toast.success("Diagnosis Excel file exported successfully.");
  };
  const exportPDF = () => {
    if (diagnoses.length === 0) {
      toast.error("No diagnosis records available to download.");
      return;
    }

    try {
      downloadTablePDF<Diagnosis>({
        title: "Diagnosis Management Report",
        fileName: "diagnosis-report",
        orientation: "landscape",

        columns: [
          {
            header: "Sr. No.",
            value: (item: Diagnosis) => {
              const index = diagnoses.findIndex((diagnosis) => diagnosis._id === item._id);

              return index + 1;
            },
          },
          {
            header: "Diagnosis Name",
            value: (item: Diagnosis) => item.diagnosisName,
          },
          {
            header: "Diagnosis Code",
            value: (item: Diagnosis) => item.diagnosisCode,
          },
          {
            header: "Category",
            value: (item: Diagnosis) => item.diagnosisCategory,
          },
          {
            header: "Status",
            value: (item: Diagnosis) => item.status,
          },
          {
            header: "Created Date",
            value: (item: Diagnosis) => formatDate(item.createdAt),
          },
        ],

        rows: diagnoses,
      });

      toast.success("Diagnosis PDF downloaded successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to generate diagnosis PDF.");
    }
  };
  const printReport = () => {
    window.print();
  };

  const columns: DataTableColumn<Diagnosis>[] = [
    {
      key: "select",
      header: "",
      render: (diagnosis) => (
        <Checkbox
          checked={selectedDiagnosisIds.includes(diagnosis._id)}
          onCheckedChange={(checked) => handleSelectRow(diagnosis._id, checked === true)}
          aria-label={`Select ${diagnosis.diagnosisName}`}
        />
      ),
    },
    {
      key: "number",
      header: "S.No.",
      render: (diagnosis) => {
        const index = filteredDiagnoses.findIndex((item) => item._id === diagnosis._id);

        return (currentPage - 1) * pageSize + index + 1;
      },
    },
    {
      key: "diagnosisName",
      header: "Diagnosis Name",
      render: (diagnosis) => (
        <div className="min-w-[180px]">
          <p className="font-medium">{diagnosis.diagnosisName}</p>

          {diagnosis.shortName && (
            <p className="text-xs text-muted-foreground">{diagnosis.shortName}</p>
          )}
        </div>
      ),
    },
    {
      key: "diagnosisCode",
      header: "Diagnosis Code",
      render: (diagnosis) => <span className="font-medium">{diagnosis.diagnosisCode}</span>,
    },
    {
      key: "icdCode",
      header: "ICD Code",
      render: (diagnosis) => diagnosis.icdCode || "-",
    },
    {
      key: "diagnosisCategory",
      header: "Category",
      render: (diagnosis) => diagnosis.diagnosisCategory || "-",
    },
    {
      key: "diagnosisType",
      header: "Type",
      render: (diagnosis) => diagnosis.diagnosisType || "-",
    },
    {
      key: "status",
      header: "Status",
      render: (diagnosis) => (
        <button
          type="button"
          onClick={() => openStatusDialog(diagnosis)}
          className="cursor-pointer"
          title="Change status"
        >
          <StatusBadge status={diagnosis.status} />
        </button>
      ),
    },
    {
      key: "createdAt",
      header: "Created Date",
      render: (diagnosis) => (
        <span className="whitespace-nowrap">{formatDate(diagnosis.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-center",
      cellClassName: "text-center",
      render: (diagnosis) => (
        <div className="flex items-center justify-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Actions for ${diagnosis.diagnosisName}`}
                className="h-8 gap-1 px-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Actions
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-36">
              <DropdownMenuItem onClick={() => void handleView(diagnosis._id)}>
                <Eye className="mr-2 h-4 w-4" />
                View
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => handleEdit(diagnosis)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => openDeleteDialog(diagnosis)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      {loading && filteredDiagnoses.length === 0 ? (
        <DataTableSkeleton rows={8} columns={10} statCards={4} showHeader showToolbar />
      ) : (
        <div className="print-area space-y-6">
          {/* PAGE HEADER */}
          <div className="print-hide flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Stethoscope className="h-5 w-5" />
              </div>

              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Diagnosis Management</h1>

                <p className="max-w-xl text-sm text-muted-foreground">
                  Manage diagnosis master data and clinical classification.
                </p>
              </div>
            </div>
          </div>

          {/* KPI CARDS */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <KpiCard
              title="Total Diagnoses"
              value={totalDiagnoses}
              description="All diagnosis records"
              icon={FileText}
              className="border-sky-200 bg-sky-50/60"
              iconClassName="bg-sky-100 text-sky-600"
            />

            <KpiCard
              title="Active"
              value={activeDiagnoses}
              description="Currently active"
              icon={Activity}
              className="border-emerald-200 bg-emerald-50/60"
              iconClassName="bg-emerald-100 text-emerald-600"
            />

            <KpiCard
              title="Inactive"
              value={inactiveDiagnoses}
              description="Currently inactive"
              icon={X}
              className="border-rose-200 bg-rose-50/60"
              iconClassName="bg-rose-100 text-rose-600"
            />

            <KpiCard
              title="ICD Mapped"
              value={icdMappedDiagnoses}
              description="Records with ICD code"
              icon={Stethoscope}
              className="border-violet-200 bg-violet-50/60"
              iconClassName="bg-violet-100 text-violet-600"
            />
          </div>

          {/* DIAGNOSIS LIST */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-background shadow-sm">
            {/* LIST HEADER */}
            <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Diagnosis List</h2>

                <p className="text-sm text-muted-foreground">
                  Total Records: {filteredDiagnoses.length}
                </p>
              </div>

              <div className="print-hide flex w-full flex-wrap items-center gap-2 lg:w-auto">
                {selectedDiagnosisIds.length > 0 && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={openBulkDeleteDialog}
                    disabled={deleting}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Selected ({selectedDiagnosisIds.length})
                  </Button>
                )}

                <Button type="button" variant="outline" size="sm" onClick={exportExcel}>
                  <Download className="mr-2 h-4 w-4" />
                  Export Excel
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={exportPDF}
                  disabled={loading || diagnoses.length === 0}
                  title="Download Diagnosis Report as PDF"
                >
                  <FileDown className="mr-2 h-4 w-4" />
                  Download PDF
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={printReport}>
                  <Printer className="mr-2 h-4 w-4" />
                  Print Report
                </Button>
                <div className="flex gap-2">
                  <RefreshButton onRefresh={() => void loadDiagnoses()} loading={loading} />

                  {/*  Add Diagnosis button  */}

                  <Button type="button" size="sm" onClick={handleAdd}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add New Diagnosis
                  </Button>
                </div>
              </div>
            </div>
            {/* FILTER BAR */}
            <div className="print-hide border-b border-slate-200 px-3 py-4 sm:px-5">
              <div className=" flex flex-col gap-3 lg:flex-row lg:items-center">
                {/* SEARCH */}
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  onClear={clearSearch}
                  placeholder="Search by name, code, ICD code..."
                  containerClassName="lg:max-w-md"
                />

                {/* FILTER BUTTON */}
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setFilterOpen((current) => !current)}
                    className="shrink-0"
                  >
                    <Filter className="mr-2 h-4 w-4" />
                    Filters
                    {hasActiveFilters && (
                      <span className="ml-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                        {
                          [
                            statusFilter !== "ALL",
                            categoryFilter !== "ALL",
                            typeFilter !== "ALL",
                            Boolean(fromDate),
                            Boolean(toDate),
                          ].filter(Boolean).length
                        }
                      </span>
                    )}
                  </Button>

                  {/* MAIN CLEAR-ALL X */}
                  {hasActiveFilters && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title="Clear all filters"
                      aria-label="Clear all filters"
                      onClick={closeAndClearFilters}
                      className="h-9 w-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* FILTER PANEL */}
              {filterOpen && (
                <div className="mt-4 rounded-lg border border-slate-200 bg-muted/20 p-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
                    {/* STATUS */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Status</label>

                      <div className="flex items-center gap-2">
                        <SearchableSelect
                          value={statusFilter}
                          onValueChange={setStatusFilter}
                          options={statusOptions}
                          placeholder="All Status"
                          searchPlaceholder="Search status..."
                          disabled={loading}
                        />

                        {statusFilter !== "ALL" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Clear status filter"
                            aria-label="Clear status filter"
                            onClick={() => setStatusFilter("ALL")}
                            className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* CATEGORY */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Category</label>

                      <div className="flex items-center gap-2">
                        <SearchableSelect
                          value={categoryFilter}
                          onValueChange={setCategoryFilter}
                          options={categoryOptions}
                          placeholder="All Categories"
                          searchPlaceholder="Search categories..."
                          disabled={loading}
                        />

                        {categoryFilter !== "ALL" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Clear category filter"
                            aria-label="Clear category filter"
                            onClick={() => setCategoryFilter("ALL")}
                            className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* TYPE */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Type</label>

                      <div className="flex items-center gap-2">
                        <SearchableSelect
                          value={typeFilter}
                          onValueChange={setTypeFilter}
                          options={typeOptions}
                          placeholder="All Types"
                          searchPlaceholder="Search types..."
                          disabled={loading}
                        />

                        {typeFilter !== "ALL" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Clear type filter"
                            aria-label="Clear type filter"
                            onClick={() => setTypeFilter("ALL")}
                            className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* FROM DATE */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium">From Date</label>

                      <div className="flex items-center gap-2">
                        <Input
                          type="date"
                          value={fromDate}
                          onChange={(event) => setFromDate(event.target.value)}
                          className="flex-1"
                        />

                        {fromDate && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Clear from date"
                            aria-label="Clear from date"
                            onClick={() => setFromDate("")}
                            className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* TO DATE */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium">To Date</label>

                      <div className="flex items-center gap-2">
                        <Input
                          type="date"
                          value={toDate}
                          onChange={(event) => setToDate(event.target.value)}
                          className="flex-1"
                        />

                        {toDate && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Clear to date"
                            aria-label="Clear to date"
                            onClick={() => setToDate("")}
                            className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* TABLE */}
            <div className="min-w-0 px-2 sm:px-5">
              {/* SELECT ALL */}
              {!loading && paginatedDiagnoses.length > 0 && (
                <div className="print-hide flex items-center gap-2 border-t border-slate-200 px-5 py-3">
                  <Checkbox
                    checked={allCurrentPageSelected}
                    onCheckedChange={(checked) => handleSelectAll(checked === true)}
                    aria-label="Select all diagnoses on this page"
                  />

                  <span className="text-sm text-muted-foreground">Select all on this page</span>
                </div>
              )}
              <DataTable
                columns={columns}
                data={paginatedDiagnoses}
                getRowKey={(row) => row._id}
                loading={loading}
                emptyMessage={
                  hasActiveFilters
                    ? "No diagnoses match the selected filters."
                    : "No diagnosis records found."
                }
              />
            </div>

            {/* PAGINATION */}
            {!loading && filteredDiagnoses.length > 0 && (
              <div className="print-hide flex flex-col gap-3 border-t border-slate-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <DataTablePageSize
                  value={pageSize}
                  onChange={(value) => {
                    setPageSize(value);
                    setCurrentPage(1);
                  }}
                />

                <DataTablePagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </section>

          {/* ERROR STATE */}
          {loadError && !loading && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
              <p className="font-medium text-destructive">Unable to load diagnoses</p>

              <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>

              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={() => void loadDiagnoses()}
              >
                Retry
              </Button>
            </div>
          )}

          {/* ADD / EDIT FORM */}
          <FormDialog
            open={formOpen}
            onOpenChange={(open) => {
              if (!open) {
                handleFormCancel();
              }
            }}
            title={editingDiagnosis ? "Edit Diagnosis" : "Add New Diagnosis"}
            description={
              editingDiagnosis
                ? "Update the diagnosis master record."
                : "Enter the diagnosis details to create a new master record."
            }
            scrollable
            className="min-w-0"
          >
            <DiagnosisForm
              diagnosis={editingDiagnosis}
              onSuccess={() => void handleFormSuccess()}
              onCancel={handleFormCancel}
              categoryOptions={categoryOptions.filter((option) => option.value !== "ALL")}
              typeOptions={typeOptions.filter((option) => option.value !== "ALL")}
            />
          </FormDialog>

          {/* VIEW DETAILS */}
          <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
            <DialogContent
              className="
    w-[calc(100%-1rem)]
    min-w-0
    max-w-3xl
    max-h-[90dvh]
    overflow-x-hidden
    overflow-y-auto
    rounded-xl
    p-4
    sm:w-[calc(100%-2rem)]
    sm:p-6
  "
            >
              <DialogHeader>
                <DialogTitle>Diagnosis Details</DialogTitle>

                <DialogDescription>View complete information for this diagnosis.</DialogDescription>
              </DialogHeader>

              {detailsLoading ? (
                <div className="flex min-h-[220px] items-center justify-center">
                  <div className="text-sm text-muted-foreground">Loading diagnosis details...</div>
                </div>
              ) : selectedDiagnosis ? (
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-muted/20 p-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Diagnosis
                      </p>

                      <h3 className="mt-1 text-xl font-semibold">
                        {selectedDiagnosis.diagnosisName}
                      </h3>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {selectedDiagnosis.diagnosisCode}
                      </p>
                    </div>

                    <StatusBadge status={selectedDiagnosis.status} />
                  </div>

                  <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailItem label="Diagnosis Name" value={selectedDiagnosis.diagnosisName} />

                    <DetailItem label="Diagnosis Code" value={selectedDiagnosis.diagnosisCode} />

                    <DetailItem label="ICD Code" value={selectedDiagnosis.icdCode} />

                    <DetailItem label="ICD Version" value={selectedDiagnosis.icdVersion} />

                    <DetailItem label="Category" value={selectedDiagnosis.diagnosisCategory} />

                    <DetailItem label="Type" value={selectedDiagnosis.diagnosisType} />

                    <DetailItem label="Short Name" value={selectedDiagnosis.shortName} />

                    <DetailItem
                      label="Created Date"
                      value={formatDate(selectedDiagnosis.createdAt)}
                    />

                    <DetailItem
                      label="Updated Date"
                      value={formatDate(selectedDiagnosis.updatedAt)}
                    />
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Description
                    </p>

                    <p
                      className="
    mt-2
    min-w-0
    max-w-full
    whitespace-pre-wrap
    break-all
    text-sm
    leading-6
  "
                    >
                      {selectedDiagnosis.description || "No description provided."}
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                    <div>
                      <p className="font-medium">Diagnosis Status</p>

                      <p className="text-sm text-muted-foreground">
                        Activate or deactivate this diagnosis.
                      </p>
                    </div>

                    <Switch
                      checked={selectedDiagnosis.status === "ACTIVE"}
                      onCheckedChange={() => openStatusDialog(selectedDiagnosis)}
                    />
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  Diagnosis details could not be loaded.
                </div>
              )}

              <DialogFooter>
                {selectedDiagnosis && (
                  <Button
                    type="button"
                    onClick={() => {
                      setDetailsDialogOpen(false);
                      handleEdit(selectedDiagnosis);
                    }}
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Diagnosis
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {/* STATUS CONFIRMATION */}
          <Dialog
            open={statusDialogOpen}
            onOpenChange={(open) => {
              if (!statusChanging) {
                setStatusDialogOpen(open);
              }
            }}
          >
            <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl">
              {statusDiagnosis && (
                <>
                  <DialogHeader>
                    <DialogTitle>
                      {statusDiagnosis.status === "ACTIVE"
                        ? "Deactivate Diagnosis?"
                        : "Activate Diagnosis?"}
                    </DialogTitle>

                    <DialogDescription>
                      Are you sure you want to{" "}
                      {statusDiagnosis.status === "ACTIVE" ? "deactivate" : "activate"}{" "}
                      <span className="font-medium text-foreground">
                        "{statusDiagnosis.diagnosisName}"
                      </span>
                      ?
                    </DialogDescription>
                  </DialogHeader>

                  <div
                    className={`
                  rounded-xl border p-4
                  ${
                    statusDiagnosis.status === "ACTIVE"
                      ? "border-amber-200 bg-amber-50"
                      : "border-green-200 bg-green-50"
                  }
                `}
                  >
                    <p className="text-sm">
                      {statusDiagnosis.status === "ACTIVE"
                        ? "This diagnosis will be marked as inactive and will no longer be available as an active diagnosis."
                        : "This diagnosis will be marked as active and will become available for active diagnosis usage again."}
                    </p>
                  </div>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStatusDialogOpen(false)}
                      disabled={statusChanging}
                    >
                      Cancel
                    </Button>

                    <Button
                      type="button"
                      variant={statusDiagnosis.status === "ACTIVE" ? "destructive" : "default"}
                      onClick={handleStatusChange}
                      disabled={statusChanging}
                    >
                      {statusChanging ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Updating...
                        </>
                      ) : statusDiagnosis.status === "ACTIVE" ? (
                        "Deactivate"
                      ) : (
                        "Activate"
                      )}
                    </Button>
                  </DialogFooter>
                </>
              )}
            </DialogContent>
          </Dialog>
          {/* DELETE CONFIRMATION */}
          <ConfirmDialog
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
            title={
              deleteMode === "BULK"
                ? `Delete ${selectedDiagnosisIds.length} Diagnoses?`
                : "Delete Diagnosis?"
            }
            description={
              deleteMode === "BULK"
                ? `Are you sure you want to delete ${selectedDiagnosisIds.length} selected diagnosis ${
                    selectedDiagnosisIds.length === 1 ? "record" : "records"
                  }? This will perform a soft delete and remove them from the active diagnosis list.`
                : `Are you sure you want to delete ${
                    deleteTarget?.diagnosisName ?? "this diagnosis"
                  }? This will perform a soft delete and remove the record from the active diagnosis list.`
            }
            confirmText={deleting ? "Deleting..." : "Delete"}
            cancelText="Cancel"
            onConfirm={() => (deleteMode === "BULK" ? handleBulkDelete() : handleDelete())}
            destructive
            loading={deleting}
          />
        </div>
      )}
    </PageContainer>
  );
}
