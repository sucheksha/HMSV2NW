import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  Monitor,
  UserRound,
  CheckCircle2,
  PauseCircle,
  Plus,
  Eye,
  Pencil,
  Printer,
  FileDown,
  FileText,
  Trash2,
  MoreHorizontal,
  Filter,
  Download,
  X,
} from "lucide-react";
import { downloadStaffProfileCards } from "./staffProfileCard.pdf";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { downloadTablePDF } from "@/components/common/pdfExport";
import { PageContainer } from "@/components/common/PageContainer";
import { KpiCard } from "@/components/common/KpiCard/KpiCard";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormDialog } from "@/components/common/FormDialog";
import { SearchInput } from "@/components/common/SearchInput";
import { RefreshButton } from "@/components/common/RefreshButton";
import { StaffDocuments } from "./StaffDocuments";
import {
  DataTable,
  DataTablePageSize,
  DataTablePagination,
  DataTableSelection,
  type DataTableColumn,
} from "@/components/common/DataTable";

import { DataTableSkeleton } from "@/components/common/DataTable/DataTableSkeleton";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { SearchableSelect } from "@/components/common/forms/SearchableSelect";
import { StaffForm } from "./StaffForm";
import { StaffDetails } from "./StaffDetails";

import { getStaff, getStaffById, createStaff, updateStaff, deleteStaff } from "./staff.service";

import type {
  Staff,
  StaffListQuery,
  StaffPagination,
  CreateStaffRequest,
  UpdateStaffRequest,
  StaffStatus,
  StaffAccountType,
} from "./staff.types";

import { getDepartments } from "@/modules/master/department/department.service";
import { getRoles } from "@/modules/master/roles/role.service";

import type { Department } from "@/modules/master/department/department.types";
import type { Role } from "@/modules/master/roles/role.types";

// ==========================================
// 1. Types
// ==========================================

type AccountTab = "ALL" | "SYSTEM_USER" | "EMPLOYEE_ONLY";

interface StaffKpis {
  totalStaff: number;
  systemUsers: number;
  employeeOnly: number;
  activeStaff: number;
  inactiveStaff: number;
}

const DEFAULT_PAGINATION: StaffPagination = {
  totalRecords: 0,
  currentPage: 1,
  totalPages: 1,
  limit: 10,
  hasNextPage: false,
  hasPreviousPage: false,
};

const EMPTY_KPIS: StaffKpis = {
  totalStaff: 0,
  systemUsers: 0,
  employeeOnly: 0,
  activeStaff: 0,
  inactiveStaff: 0,
};

// ==========================================
// 2. Helper Functions
// ==========================================

const getDepartmentName = (staff: Staff, departments: Department[]): string => {
  const department = staff.departmentId;

  if (!department) return "-";

  if (typeof department !== "string") {
    return department.departmentName;
  }

  return departments.find((item) => item._id === department)?.departmentName ?? "-";
};

const getDesignationName = (staff: Staff, designations: Role[]): string => {
  const designation = staff.designationId;

  if (!designation) return "-";

  if (typeof designation !== "string") {
    return designation.roleName;
  }

  return designations.find((item) => item._id === designation)?.roleName ?? "-";
};

const formatLabel = (value?: string | null): string => {
  if (!value) return "-";

  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
};

const getStatusVariant = (
  status: StaffStatus,
): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case "ACTIVE":
      return "default";
    case "INACTIVE":
      return "secondary";
    case "DISABLED":
      return "destructive";
    default:
      return "outline";
  }
};

const getInitials = (name: string): string => {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
};

// ==========================================
// 3. Staff Page
// ==========================================

export default function StaffPage() {
  // ----------------------------------------
  // Main Data
  // ----------------------------------------

  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [pagination, setPagination] = useState<StaffPagination>(DEFAULT_PAGINATION);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // ----------------------------------------
  // KPI Data
  // ----------------------------------------

  const [kpis, setKpis] = useState<StaffKpis>(EMPTY_KPIS);
  const [kpiLoading, setKpiLoading] = useState(true);

  // ----------------------------------------
  // Master Data
  // ----------------------------------------

  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Role[]>([]);

  // ----------------------------------------
  // Search and Filters
  // ----------------------------------------

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [accountTab, setAccountTab] = useState<AccountTab>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [designationFilter, setDesignationFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [employmentFilter, setEmploymentFilter] = useState("ALL");
  const [genderFilter, setGenderFilter] = useState("ALL");

  // ----------------------------------------
  // Pagination
  // ----------------------------------------

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // ----------------------------------------
  // Dialogs
  // ----------------------------------------
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const [documentsStaff, setDocumentsStaff] = useState<Staff | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);

  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<Staff | null>(null);
  const [nextStatus, setNextStatus] = useState<"ACTIVE" | "INACTIVE" | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 4. Search Debounce
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmedSearch = search.trim();

      setDebouncedSearch(trimmedSearch.length >= 2 ? trimmedSearch : "");
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  // 5. Build Server Query
  const queryParams = useMemo<StaffListQuery>(() => {
    const params: StaffListQuery = {
      page,
      limit,
      sortBy: "createdAt",
      sortOrder: "desc",
    };

    if (debouncedSearch) {
      params.search = debouncedSearch;
    }

    if (accountTab !== "ALL") {
      params.accountType = accountTab as StaffAccountType;
    }

    if (departmentFilter !== "ALL") {
      params.departmentId = departmentFilter;
    }

    if (designationFilter !== "ALL") {
      params.designationId = designationFilter;
    }

    if (statusFilter !== "ALL") {
      params.status = statusFilter as StaffStatus;
    }

    if (employmentFilter !== "ALL") {
      params.employmentType = employmentFilter as StaffListQuery["employmentType"];
    }
    if (genderFilter !== "ALL") {
      params.gender = genderFilter as StaffListQuery["gender"];
    }
    return params;
  }, [
    page,
    limit,
    debouncedSearch,
    accountTab,
    departmentFilter,
    designationFilter,
    statusFilter,
    employmentFilter,
    genderFilter,
  ]);

  // ========================================
  // 6. Fetch Staff - Server-side Pagination
  // ========================================

  const fetchStaff = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getStaff(queryParams);

      setStaffList(result.staff);
      setPagination(result.pagination);
      setSelectedIds([]);
    } catch (error) {
      console.error("Failed to fetch staff:", error);
      toast.error("Unable to load staff records.");
      setStaffList([]);
    } finally {
      setLoading(false);
    }
  }, [queryParams]);

  useEffect(() => {
    void fetchStaff();
  }, [fetchStaff]);

  // ========================================
  // 7. Fetch KPI Statistics
  // ========================================

  const fetchKpis = useCallback(async () => {
    setKpiLoading(true);

    try {
      const [total, systemUsers, employeeOnly, active, inactive, disabled] = await Promise.all([
        getStaff({ page: 1, limit: 1 }),
        getStaff({
          page: 1,
          limit: 1,
          accountType: "SYSTEM_USER",
        }),
        getStaff({
          page: 1,
          limit: 1,
          accountType: "EMPLOYEE_ONLY",
        }),
        getStaff({
          page: 1,
          limit: 1,
          status: "ACTIVE",
        }),
        getStaff({
          page: 1,
          limit: 1,
          status: "INACTIVE",
        }),
        getStaff({
          page: 1,
          limit: 1,
          status: "DISABLED",
        }),
      ]);

      setKpis({
        totalStaff: total.pagination.totalRecords,
        systemUsers: systemUsers.pagination.totalRecords,
        employeeOnly: employeeOnly.pagination.totalRecords,
        activeStaff: active.pagination.totalRecords,
        inactiveStaff: inactive.pagination.totalRecords + disabled.pagination.totalRecords,
      });
    } catch (error) {
      console.error("Failed to fetch staff KPIs:", error);
      toast.error("Unable to load staff statistics.");
    } finally {
      setKpiLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchKpis();
  }, [fetchKpis]);

  // ========================================
  // 8. Fetch Master Dropdown Data
  // ========================================

  const fetchMasterData = useCallback(async () => {
    try {
      const [departmentData, roleResponse] = await Promise.all([
        getDepartments(),
        getRoles({ page: 1, limit: 100 }),
      ]);

      setDepartments(departmentData);

      setDesignations(roleResponse.data.roles);
    } catch (error) {
      console.error("Failed to fetch staff master data:", error);
      toast.error("Unable to load department/designation filters.");
    }
  }, []);

  useEffect(() => {
    void fetchMasterData();
  }, [fetchMasterData]);

  // ========================================
  // 9. Refresh
  // ========================================

  const handleRefresh = async () => {
    await Promise.all([fetchStaff(), fetchKpis()]);
  };

  // ========================================
  // 9A. Export Excel
  // ========================================

  const exportExcel = () => {
    if (staffList.length === 0) {
      toast.error("There are no staff records on this page to export.");
      return;
    }

    const rows = staffList.map((staff, index) => ({
      "S.No.": (pagination.currentPage - 1) * pagination.limit + index + 1,
      "Employee ID": staff.employeeId,
      "Staff Name": staff.displayName,
      Department: getDepartmentName(staff, departments),
      Designation: getDesignationName(staff, designations),
      "Account Type": formatLabel(staff.accountType),
      "Employment Type": formatLabel(staff.employmentType),
      "Employment Status": formatLabel(staff.employmentStatus),
      Status: formatLabel(staff.status),
      Email: staff.email || "-",
      Mobile: staff.mobileNumber || "-",
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Staff");

    worksheet["!cols"] = [
      { wch: 10 },
      { wch: 18 },
      { wch: 25 },
      { wch: 22 },
      { wch: 20 },
      { wch: 18 },
      { wch: 18 },
      { wch: 20 },
      { wch: 15 },
      { wch: 30 },
      { wch: 18 },
    ];

    XLSX.writeFile(workbook, "staff-report.xlsx");
    toast.success("Staff Excel file exported successfully.");
  };

  // ========================================
  // 9B. Export PDF
  // ========================================

  const exportPDF = () => {
    if (staffList.length === 0) {
      toast.error("No staff records available to download.");
      return;
    }

    try {
      downloadTablePDF<Staff>({
        title: "Staff Management Report",
        fileName: "staff-report",
        orientation: "landscape",
        columns: [
          {
            header: "Sr. No.",
            value: (staff) => {
              const index = staffList.findIndex((item) => item._id === staff._id);
              return (pagination.currentPage - 1) * pagination.limit + index + 1;
            },
          },
          {
            header: "Employee ID",
            value: (staff) => staff.employeeId,
          },
          {
            header: "Staff Name",
            value: (staff) => staff.displayName,
          },
          {
            header: "Department",
            value: (staff) => getDepartmentName(staff, departments),
          },
          {
            header: "Designation",
            value: (staff) => getDesignationName(staff, designations),
          },
          {
            header: "Account Type",
            value: (staff) => formatLabel(staff.accountType),
          },
          {
            header: "Employment",
            value: (staff) => formatLabel(staff.employmentType),
          },
          {
            header: "Status",
            value: (staff) => formatLabel(staff.status),
          },
          {
            header: "Email",
            value: (staff) => staff.email || "-",
          },
          {
            header: "Mobile",
            value: (staff) => staff.mobileNumber || "-",
          },
        ],
        rows: staffList,
      });

      toast.success("Staff PDF downloaded successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to generate PDF.");
    }
  };

  // ========================================
  // 9C. Print Report
  // ========================================

  const printReport = () => {
    window.print();
  };

  // ========================================
  // EXPORT DATA - ALL MATCHING RECORDS
  // ========================================

  const getAllFilteredStaff = async (): Promise<Staff[]> => {
    const firstResult = await getStaff({
      ...queryParams,
      page: 1,
    });

    const allRecords = [...firstResult.staff];
    const totalPages = firstResult.pagination.totalPages;

    for (let currentPage = 2; currentPage <= totalPages; currentPage++) {
      const result = await getStaff({
        ...queryParams,
        page: currentPage,
      });

      allRecords.push(...result.staff);
    }

    return allRecords;
  };

  // ========================================
  // EXPORT EXCEL - ALL MATCHING RECORDS
  // ========================================

  const handleExportExcel = async () => {
    try {
      const records = await getAllFilteredStaff();

      if (records.length === 0) {
        toast.error("No staff records available to export.");
        return;
      }

      const exportData = records.map((staff, index) => ({
        "S.No": index + 1,
        "Employee ID": staff.employeeId,
        "Staff Name": staff.displayName,
        "First Name": staff.firstName,
        "Middle Name": staff.middleName || "-",
        "Last Name": staff.lastName,
        Department: getDepartmentName(staff, departments),
        Designation: getDesignationName(staff, designations),
        "Account Type": formatLabel(staff.accountType),
        "Employment Type": formatLabel(staff.employmentType),
        "Employment Status": formatLabel(staff.employmentStatus),
        Status: formatLabel(staff.status),
        Email: staff.email || "-",
        Mobile: staff.mobileNumber || "-",
        "Joining Date": staff.joiningDate
          ? new Date(staff.joiningDate).toLocaleDateString("en-IN")
          : "-",
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "Staff");

      XLSX.writeFile(workbook, "Staff_Report.xlsx");

      toast.success("Staff Excel report downloaded.");
    } catch (error) {
      console.error("Staff Excel export failed:", error);
      toast.error("Unable to export staff records.");
    }
  };

  // ========================================
  // DOWNLOAD PDF - ALL MATCHING RECORDS
  // ========================================

  const handleDownloadPdf = async () => {
    try {
      const records = await getAllFilteredStaff();

      if (records.length === 0) {
        toast.error("No staff records available to download.");
        return;
      }

      downloadTablePDF<Staff>({
        title: "Hospital Staff Report",
        fileName: "Staff_Report",
        orientation: "landscape",
        columns: [
          {
            header: "Employee ID",
            value: (staff) => staff.employeeId,
          },
          {
            header: "Staff Name",
            value: (staff) => staff.displayName,
          },
          {
            header: "Department",
            value: (staff) => getDepartmentName(staff, departments),
          },
          {
            header: "Designation",
            value: (staff) => getDesignationName(staff, designations),
          },
          {
            header: "Account Type",
            value: (staff) => formatLabel(staff.accountType),
          },
          {
            header: "Employment",
            value: (staff) => formatLabel(staff.employmentType),
          },
          {
            header: "Status",
            value: (staff) => formatLabel(staff.status),
          },
          {
            header: "Email",
            value: (staff) => staff.email || "-",
          },
          {
            header: "Mobile",
            value: (staff) => staff.mobileNumber || "-",
          },
        ],
        rows: records,
      });

      toast.success("Staff PDF report downloaded.");
    } catch (error) {
      console.error("Staff PDF export failed:", error);
      toast.error(error instanceof Error ? error.message : "Unable to export staff PDF.");
    }
  };

  // ========================================
  // PRINT REPORT - ALL MATCHING RECORDS
  // ========================================

  const handlePrintReport = async () => {
    try {
      const records = await getAllFilteredStaff();

      if (records.length === 0) {
        toast.error("No staff records available to print.");
        return;
      }

      const printWindow = window.open("", "_blank");

      if (!printWindow) {
        toast.error("Please allow pop-ups to print the staff report.");
        return;
      }

      const escapeHtml = (value: unknown) =>
        String(value ?? "-").replace(/[&<>"']/g, (character) => {
          const entities: Record<string, string> = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          };

          return entities[character];
        });

      const rows = records
        .map(
          (staff, index) => `
            <tr>
              <td>${index + 1}</td>
              <td>${escapeHtml(staff.employeeId)}</td>
              <td>${escapeHtml(staff.displayName)}</td>
              <td>${escapeHtml(getDepartmentName(staff, departments))}</td>
              <td>${escapeHtml(getDesignationName(staff, designations))}</td>
              <td>${escapeHtml(formatLabel(staff.accountType))}</td>
              <td>${escapeHtml(formatLabel(staff.employmentType))}</td>
              <td>${escapeHtml(formatLabel(staff.status))}</td>
              <td>${escapeHtml(staff.email || "-")}</td>
              <td>${escapeHtml(staff.mobileNumber || "-")}</td>
            </tr>
          `,
        )
        .join("");

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Hospital Staff Report</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                padding: 24px;
                color: #222;
              }
              h2 { margin-bottom: 6px; }
              p { color: #666; font-size: 12px; }
              table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
                font-size: 11px;
              }
              th, td {
                border: 1px solid #ccc;
                padding: 8px;
                text-align: left;
              }
              th { background: #eaf0f6; }
              tr { page-break-inside: avoid; }
              @page { size: A4 landscape; margin: 12mm; }
              @media print {
                body { padding: 0; }
              }
            </style>
          </head>
          <body>
            <h2>Hospital Staff Report</h2>
            <p>Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))}</p>
            <p>Total Records: ${records.length}</p>
            <table>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Employee ID</th>
                  <th>Staff Name</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Account Type</th>
                  <th>Employment</th>
                  <th>Status</th>
                  <th>Email</th>
                  <th>Mobile</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
            <script>
              window.onload = () => {
                window.print();
              };
            </script>
          </body>
        </html>
      `);

      printWindow.document.close();
    } catch (error) {
      console.error("Staff print failed:", error);
      toast.error("Unable to prepare staff report for printing.");
    }
  };
  // 10. Account Tabs
  const handleAccountTabChange = (tab: AccountTab) => {
    setAccountTab(tab);
    setPage(1);
    setSelectedIds([]);
  };

  // ========================================
  // 11. Filter Changes
  // ========================================
  const handleFilterChange = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
    setSelectedIds([]);
  };

  const hasActiveFilters =
    departmentFilter !== "ALL" ||
    designationFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    employmentFilter !== "ALL" ||
    genderFilter !== "ALL";

  const activeFilterCount = [
    departmentFilter !== "ALL",
    designationFilter !== "ALL",
    statusFilter !== "ALL",
    employmentFilter !== "ALL",
    genderFilter !== "ALL",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setDepartmentFilter("ALL");
    setDesignationFilter("ALL");
    setStatusFilter("ALL");
    setEmploymentFilter("ALL");
    setGenderFilter("ALL");

    setFilterOpen(false);
    setPage(1);
    setSelectedIds([]);
  };

  const clearSearch = () => {
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
    setSelectedIds([]);
  };
  // ========================================
  // 12. Selection
  // ========================================

  const allPageSelected =
    staffList.length > 0 && staffList.every((staff) => selectedIds.includes(staff._id));

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? staffList.map((staff) => staff._id) : []);
  };

  const handleSelectRow = (staffId: string, checked: boolean) => {
    setSelectedIds((previous) =>
      checked ? [...previous, staffId] : previous.filter((id) => id !== staffId),
    );
  };

  // ========================================
  // 13. Add Staff
  // ========================================

  const handleAddStaff = () => {
    setEditingStaff(null);
    setFormOpen(true);
  };

  // ========================================
  // 14. View Staff
  // ========================================

  const handleViewStaff = async (staff: Staff) => {
    try {
      const fullStaff = await getStaffById(staff._id);

      setSelectedStaff(fullStaff);
      setDetailsOpen(true);
    } catch (error) {
      console.error("Failed to fetch staff details:", error);
      toast.error("Unable to load staff details.");
    }
  };
  // ========================================
  // STAFF PROFILE CARD DOWNLOAD
  // ========================================

  const handleDownloadStaffCard = (staff: Staff) => {
    try {
      downloadStaffProfileCards([staff], {
        getDepartmentName: (item) => getDepartmentName(item, departments),
        getDesignationName: (item) => getDesignationName(item, designations),
      });

      toast.success("Staff profile card downloaded.");
    } catch (error) {
      console.error("Staff profile card download failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Unable to download staff profile card.",
      );
    }
  };

  const handleBulkDownloadStaffCards = () => {
    const selectedStaff = staffList.filter((staff) => selectedIds.includes(staff._id));

    if (selectedStaff.length === 0) {
      toast.error("Please select at least one staff member.");
      return;
    }

    try {
      downloadStaffProfileCards(selectedStaff, {
        getDepartmentName: (item) => getDepartmentName(item, departments),
        getDesignationName: (item) => getDesignationName(item, designations),
      });

      toast.success(`Profile cards downloaded for ${selectedStaff.length} staff member(s).`);
      // Clear selection after successful download
      setSelectedIds([]);
    } catch (error) {
      console.error("Bulk staff card download failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Unable to download staff profile cards.",
      );
    }
  };

  // STAFF DOCUMENTS

  const handleStaffDocuments = (staff: Staff) => {
    setDocumentsStaff(staff);
    setDocumentsOpen(true);
  };

  // ========================================
  // LOGIN SETUP EMAIL PLACEHOLDER
  // ========================================

  const handleSendLoginSetupEmail = (staff: Staff) => {
    if (staff.accountType !== "SYSTEM_USER") return;

    if (!staff.email) {
      toast.error("Add an email address before sending a login setup link.");
      return;
    }

    toast.info(
      "Secure login setup email will be available after the email integration is implemented.",
    );
  };
  // ========================================
  // 15. Edit Staff
  // ========================================

  const handleEditStaff = async (staff: Staff) => {
    try {
      const fullStaff = await getStaffById(staff._id);

      setEditingStaff(fullStaff);
      setFormOpen(true);
    } catch (error) {
      console.error("Failed to fetch staff:", error);
      toast.error("Unable to load staff for editing.");
    }
  };

  // ========================================
  // 16. Submit Staff Form
  // ========================================

  const handleFormSubmit = async (data: CreateStaffRequest | UpdateStaffRequest) => {
    if (saving) return;

    setSaving(true);

    try {
      if (editingStaff) {
        await updateStaff(editingStaff._id, data as UpdateStaffRequest);

        toast.success("Staff updated successfully.");
      } else {
        await createStaff(data as CreateStaffRequest);

        toast.success("Staff created successfully.");
      }

      setFormOpen(false);
      setEditingStaff(null);

      await Promise.all([fetchStaff(), fetchKpis()]);
    } catch (error) {
      console.error("Staff form submission failed:", error);
      toast.error(error instanceof Error ? error.message : "Unable to save staff.");
    } finally {
      setSaving(false);
    }
  };
  // 17. Delete Staff
  const handleDeleteClick = (staff: Staff) => {
    setSelectedStaff(staff);
    setDeleteTargetIds([staff._id]);
    setDeleteOpen(true);
  };

  const handleBulkDeleteClick = () => {
    if (selectedIds.length === 0) return;

    setSelectedStaff(null);
    setDeleteTargetIds([...selectedIds]);
    setDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteTargetIds.length === 0 || deleting) return;

    setDeleting(true);

    try {
      const results = await Promise.allSettled(deleteTargetIds.map((id) => deleteStaff(id)));

      const succeeded = results.filter((result) => result.status === "fulfilled").length;

      const failed = results.length - succeeded;

      if (succeeded > 0) {
        toast.success(`${succeeded} staff record(s) deleted successfully.`);
      }

      if (failed > 0) {
        toast.error(`${failed} staff record(s) could not be deleted.`);
      }

      setDeleteOpen(false);
      setSelectedStaff(null);
      setDeleteTargetIds([]);
      setSelectedIds([]);

      await Promise.all([fetchStaff(), fetchKpis()]);
    } catch {
      toast.error("Unable to delete staff records.");
    } finally {
      setDeleting(false);
    }
  };
  // ========================================
  // Activate / Deactivate Staff
  // ========================================

  const handleStatusChangeClick = (staff: Staff) => {
    if (staff.status === "DISABLED") return;

    setStatusTarget(staff);
    setNextStatus(staff.status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
    setStatusDialogOpen(true);
  };

  const handleStatusConfirm = async () => {
    if (!statusTarget || !nextStatus || updatingStatus) return;

    setUpdatingStatus(true);

    try {
      await updateStaff(statusTarget._id, { status: nextStatus });

      toast.success(
        nextStatus === "ACTIVE"
          ? "Staff activated successfully."
          : "Staff deactivated successfully.",
      );

      setStatusDialogOpen(false);
      setStatusTarget(null);
      setNextStatus(null);

      await Promise.all([fetchStaff(), fetchKpis()]);
    } catch (error) {
      console.error("Failed to update staff status:", error);
      toast.error("Unable to update staff status.");
    } finally {
      setUpdatingStatus(false);
    }
  };
  // ========================================
  // 18. Table Columns
  // ========================================

  const columns: DataTableColumn<Staff>[] = [
    {
      key: "selection",
      header: "",
      headerClassName: "w-12 print:hidden",
      cellClassName: "w-12 print:hidden",
      render: (staff) => (
        <DataTableSelection
          checked={selectedIds.includes(staff._id)}
          onCheckedChange={(checked) => handleSelectRow(staff._id, checked)}
        />
      ),
    },
    {
      key: "serial",
      header: "#",
      headerClassName: "w-12 text-center",
      cellClassName: "text-center",
      render: (staff) =>
        (pagination.currentPage - 1) * pagination.limit +
        staffList.findIndex((item) => item._id === staff._id) +
        1,
    },
    {
      key: "employeeId",
      header: "Employee ID",
      cellClassName: "font-medium whitespace-nowrap",
      render: (staff) => staff.employeeId,
    },
    {
      key: "staffName",
      header: "Staff Name",
      cellClassName: "min-w-[220px]",
      render: (staff) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {getInitials(staff.displayName)}
          </div>

          <div className="min-w-0">
            <p className="font-semibold text-foreground">{staff.displayName}</p>

            <p className="max-w-[200px] truncate text-xs text-muted-foreground">
              {staff.email || staff.mobileNumber || "-"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (staff) => getDepartmentName(staff, departments),
    },
    {
      key: "designation",
      header: "Designation",
      render: (staff) => getDesignationName(staff, designations),
    },
    {
      key: "accountType",
      header: "Account Type",
      render: (staff) => (
        <Badge
          variant={staff.accountType === "SYSTEM_USER" ? "default" : "outline"}
          className="whitespace-nowrap"
        >
          {formatLabel(staff.accountType)}
        </Badge>
      ),
    },
    {
      key: "employmentType",
      header: "Employment",
      render: (staff) => formatLabel(staff.employmentType),
    },
    {
      key: "status",
      header: "Status",
      render: (staff) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={staff.status === "DISABLED"}
          onClick={() => handleStatusChangeClick(staff)}
          className="h-auto p-0 hover:bg-transparent"
          title={
            staff.status === "DISABLED"
              ? "Disabled accounts require a separate workflow"
              : `Click to ${staff.status === "ACTIVE" ? "deactivate" : "activate"}`
          }
        >
          <Badge
            variant={getStatusVariant(staff.status)}
            className={`whitespace-nowrap ${
              staff.status === "ACTIVE"
                ? "border border-emerald-500 bg-emerald-50 text-emerald-700"
                : staff.status === "INACTIVE"
                  ? "border border-rose-500 bg-rose-50 text-rose-700"
                  : ""
            }`}
          >
            {formatLabel(staff.status)}
          </Badge>
        </Button>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-center",
      cellClassName: "text-center",
      render: (staff) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2">
              Actions
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => void handleViewStaff(staff)}>
              <Eye className="mr-2 h-4 w-4" />
              View Details
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => void handleEditStaff(staff)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit Staff
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDownloadStaffCard(staff)}>
              <Download className="mr-2 h-4 w-4" />
              Download Profile Card
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleStaffDocuments(staff)}>
              <FileText className="mr-2 h-4 w-4" />
              Documents
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => handleDeleteClick(staff)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Staff
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  // ========================================
  // 19. Initial Loading Skeleton
  // ========================================

  if (loading && staffList.length === 0 && page === 1) {
    return (
      <PageContainer>
        <DataTableSkeleton rows={8} columns={10} statCards={5} showHeader showTabs showToolbar />
      </PageContainer>
    );
  }

  // ========================================
  // 20. Main UI
  // ========================================

  return (
    <PageContainer>
      {/* ================================== */}
      {/* PAGE HEADER */}
      {/* ================================== */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="h-6 w-6" />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">Staff Management</h1>

            <p className="text-sm text-muted-foreground">
              Manage hospital staff, their details, and system access.
            </p>
          </div>
        </div>
      </div>

      {/* ================================== */}
      {/* KPI CARDS */}
      {/* ================================== */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          title="Total Staff"
          value={kpis.totalStaff}
          description="All registered staff members"
          icon={Users}
          className="border-primary/20 bg-primary/5"
          iconClassName="bg-primary/10 text-primary"
        />

        <KpiCard
          title="System Users"
          value={kpis.systemUsers}
          description="Staff with HMS login access"
          icon={Monitor}
          className="border-blue-200 bg-blue-50/50"
          iconClassName="bg-blue-100 text-blue-600"
        />

        <KpiCard
          title="Employee Only"
          value={kpis.employeeOnly}
          description="Staff without HMS login access"
          icon={UserRound}
          className="border-violet-200 bg-violet-50/50"
          iconClassName="bg-violet-100 text-violet-600"
        />

        <KpiCard
          title="Active Staff"
          value={kpis.activeStaff}
          description="Currently active accounts"
          icon={CheckCircle2}
          className="border-emerald-200 bg-emerald-50/50"
          iconClassName="bg-emerald-100 text-emerald-600"
        />

        <KpiCard
          title="Inactive Staff"
          value={kpis.inactiveStaff}
          description="Inactive or disabled accounts"
          icon={PauseCircle}
          className="border-rose-200 bg-rose-50/50"
          iconClassName="bg-rose-100 text-rose-600"
        />
      </div>

      {/* ================================== */}
      {/* STAFF LIST CONTAINER */}
      {/* ================================== */}
      <div className="print-area">
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          {/* LIST HEADER */}

          <div className="print-hide flex flex-col justify-between gap-4 border-b p-4 sm:p-5 xl:flex-row xl:items-center">
            <div>
              <h2 className="text-lg font-semibold">Staff List</h2>

              <p className="text-sm text-muted-foreground">
                Total Records: {pagination.totalRecords}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedIds.length > 0 && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBulkDownloadStaffCards}
                    disabled={loading}
                  >
                    <FileDown className="mr-2 h-4 w-4" />
                    Download Cards ({selectedIds.length})
                  </Button>

                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleBulkDeleteClick}
                    disabled={deleting}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Selected ({selectedIds.length})
                  </Button>
                </>
              )}

              <RefreshButton onRefresh={handleRefresh} loading={loading || kpiLoading} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleExportExcel()}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Excel
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleDownloadPdf()}
                disabled={loading || staffList.length === 0}
              >
                <FileDown className="mr-2 h-4 w-4" />
                Download PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handlePrintReport()}
              >
                <Printer className="mr-2 h-4 w-4" />
                Print Report
              </Button>
              <Button type="button" size="sm" onClick={handleAddStaff}>
                <Plus className="mr-2 h-4 w-4" />
                Add Staff
              </Button>
            </div>
          </div>

          {/* ================================== */}
          {/* ACCOUNT TYPE TABS */}
          {/* ================================== */}

          <div className="print-hide grid grid-cols-1 gap-2 border-b p-3 sm:flex sm:flex-wrap sm:p-4">
            <Button
              className="w-full sm:w-auto"
              size="sm"
              variant={accountTab === "ALL" ? "default" : "outline"}
              onClick={() => handleAccountTabChange("ALL")}
            >
              All Staff
            </Button>

            <Button
              className="w-full sm:w-auto"
              size="sm"
              variant={accountTab === "SYSTEM_USER" ? "default" : "outline"}
              onClick={() => handleAccountTabChange("SYSTEM_USER")}
            >
              System Users
            </Button>

            <Button
              className="w-full sm:w-auto"
              size="sm"
              variant={accountTab === "EMPLOYEE_ONLY" ? "default" : "outline"}
              onClick={() => handleAccountTabChange("EMPLOYEE_ONLY")}
            >
              Employee Only
            </Button>
          </div>

          {/* SEARCH AND FILTER TOOLBAR */}

          <div className="print-hide border-b p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <SearchInput
                value={search}
                onChange={(value) => {
                  setSearch(value.slice(0, 100));
                  setPage(1);
                  setSelectedIds([]);
                }}
                onClear={clearSearch}
                placeholder="Search by name, Employee ID, email, mobile..."
                maxLength={100}
                containerClassName="w-full sm:flex-1 sm:max-w-md"
              />

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilterOpen((current) => !current)}
                  className="w-full shrink-0 sm:w-auto"
                >
                  <Filter className="mr-2 h-4 w-4" />
                  Filters
                  {hasActiveFilters && (
                    <span className="ml-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>

                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title="Clear all filters"
                    aria-label="Clear all filters"
                    onClick={clearFilters}
                    className="h-9 w-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* FILTER PANEL */}

            {filterOpen && (
              <div className="mt-4 rounded-lg border bg-muted/20 p-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                  {/* DEPARTMENT */}

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Department</label>

                    <div className="flex items-center gap-2">
                      <SearchableSelect
                        value={departmentFilter}
                        onValueChange={(value) => handleFilterChange(setDepartmentFilter, value)}
                        placeholder="All Departments"
                        searchPlaceholder="Search department..."
                        options={[
                          { value: "ALL", label: "All Departments" },
                          ...departments
                            .filter((item) => item.status === "ACTIVE")
                            .map((department) => ({
                              value: department._id,
                              label: department.departmentName,
                            })),
                        ]}
                      />

                      {departmentFilter !== "ALL" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Clear department"
                          onClick={() => handleFilterChange(setDepartmentFilter, "ALL")}
                          className="h-9 w-9 shrink-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* DESIGNATION */}

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Designation</label>

                    <div className="flex items-center gap-2">
                      <SearchableSelect
                        value={designationFilter}
                        onValueChange={(value) => handleFilterChange(setDesignationFilter, value)}
                        placeholder="All Designations"
                        searchPlaceholder="Search designation..."
                        options={[
                          { value: "ALL", label: "All Designations" },
                          ...designations
                            .filter((item) => item.status === "ACTIVE")
                            .map((designation) => ({
                              value: designation._id,
                              label: designation.roleName,
                            })),
                        ]}
                      />

                      {designationFilter !== "ALL" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Clear designation"
                          onClick={() => handleFilterChange(setDesignationFilter, "ALL")}
                          className="h-9 w-9 shrink-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* STATUS */}

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Status</label>

                    <div className="flex items-center gap-2">
                      <SearchableSelect
                        value={statusFilter}
                        onValueChange={(value) => handleFilterChange(setStatusFilter, value)}
                        placeholder="All Status"
                        searchPlaceholder="Search status..."
                        options={[
                          { value: "ALL", label: "All Status" },
                          { value: "ACTIVE", label: "Active" },
                          { value: "INACTIVE", label: "Inactive" },
                          { value: "DISABLED", label: "Disabled" },
                        ]}
                      />

                      {statusFilter !== "ALL" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Clear status"
                          onClick={() => handleFilterChange(setStatusFilter, "ALL")}
                          className="h-9 w-9 shrink-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* EMPLOYMENT TYPE */}

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Employment Type</label>

                    <div className="flex items-center gap-2">
                      <SearchableSelect
                        value={employmentFilter}
                        onValueChange={(value) => handleFilterChange(setEmploymentFilter, value)}
                        placeholder="All Employment Types"
                        searchPlaceholder="Search employment type..."
                        options={[
                          { value: "ALL", label: "All Employment Types" },
                          ...[
                            { value: "FULL_TIME", label: "Full Time" },
                            { value: "PART_TIME", label: "Part Time" },
                            { value: "CONTRACT", label: "Contract" },
                            { value: "VISITING", label: "Visiting" },
                            { value: "TRAINEE", label: "Trainee" },
                          ],
                        ]}
                      />

                      {employmentFilter !== "ALL" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Clear employment type"
                          onClick={() => handleFilterChange(setEmploymentFilter, "ALL")}
                          className="h-9 w-9 shrink-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* GENDER */}

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Gender</label>

                    <div className="flex items-center gap-2">
                      <SearchableSelect
                        value={genderFilter}
                        onValueChange={(value) => handleFilterChange(setGenderFilter, value)}
                        placeholder="All Genders"
                        searchPlaceholder="Search gender..."
                        options={[
                          { value: "ALL", label: "All Genders" },
                          { value: "MALE", label: "Male" },
                          { value: "FEMALE", label: "Female" },
                          { value: "OTHER", label: "Other" },
                        ]}
                      />

                      {genderFilter !== "ALL" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Clear gender"
                          onClick={() => handleFilterChange(setGenderFilter, "ALL")}
                          className="h-9 w-9 shrink-0"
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
          {/* SELECT ALL */}
          <div className="print-hide flex flex-wrap items-center gap-3 border-b px-4 py-3 sm:px-5">
            <Checkbox
              checked={allPageSelected}
              onCheckedChange={(checked) => handleSelectAll(checked === true)}
              aria-label="Select all staff on this page"
            />
            <span className="text-sm text-muted-foreground">Select all on this page</span>
            {selectedIds.length > 0 && (
              <span className="text-sm font-medium text-primary">
                {selectedIds.length} selected
              </span>
            )}
          </div>
          {/* ================================== */}
          {/* MOBILE STAFF CARDS */}
          {/* ================================== */}

          <div className="space-y-3 p-3 md:hidden">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="animate-pulse space-y-3 rounded-xl border p-4">
                    <div className="h-4 w-1/2 rounded bg-muted" />
                    <div className="h-3 w-2/3 rounded bg-muted" />
                    <div className="h-3 w-1/3 rounded bg-muted" />
                  </div>
                ))}
              </div>
            ) : staffList.length === 0 ? (
              <div className="rounded-xl border px-4 py-10 text-center text-sm text-muted-foreground">
                {debouncedSearch.length >= 2
                  ? "No staff records match your search."
                  : hasActiveFilters
                    ? "No staff records match the selected filters."
                    : "No staff records found."}
              </div>
            ) : (
              staffList.map((staff, index) => (
                <div key={staff._id} className="rounded-xl border bg-card p-4 shadow-sm">
                  {/* CARD HEADER */}

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <Checkbox
                        checked={selectedIds.includes(staff._id)}
                        onCheckedChange={(checked) => handleSelectRow(staff._id, checked === true)}
                        aria-label={`Select ${staff.displayName}`}
                        className="mt-1"
                      />

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {getInitials(staff.displayName)}
                      </div>

                      <div className="min-w-0">
                        <p className="break-words font-semibold text-foreground">
                          {staff.displayName}
                        </p>

                        <p className="text-xs text-muted-foreground">{staff.employeeId}</p>

                        <p className="mt-1 break-all text-xs text-muted-foreground">
                          {staff.email || staff.mobileNumber || "-"}
                        </p>
                      </div>
                    </div>

                    {/* CARD ACTIONS */}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 shrink-0"
                          aria-label={`Actions for ${staff.displayName}`}
                        >
                          <MoreHorizontal className="h-5 w-5" />
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => void handleViewStaff(staff)}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>

                        <DropdownMenuItem onClick={() => void handleEditStaff(staff)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit Staff
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDownloadStaffCard(staff)}>
                          <Download className="mr-2 h-4 w-4" />
                          Download Profile Card
                        </DropdownMenuItem>

                        <DropdownMenuItem onClick={() => handleStaffDocuments(staff)}>
                          <FileText className="mr-2 h-4 w-4" />
                          Documents
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => handleDeleteClick(staff)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Staff
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* CARD DETAILS */}

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Department</p>
                      <p className="break-words text-sm font-medium">
                        {getDepartmentName(staff, departments)}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Designation</p>
                      <p className="break-words text-sm font-medium">
                        {getDesignationName(staff, designations)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">Account Type</p>
                      <Badge
                        variant={staff.accountType === "SYSTEM_USER" ? "default" : "outline"}
                        className="mt-1"
                      >
                        {formatLabel(staff.accountType)}
                      </Badge>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">Employment</p>
                      <p className="mt-1 text-sm font-medium">
                        {formatLabel(staff.employmentType)}
                      </p>
                    </div>
                  </div>

                  {/* CARD FOOTER */}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={staff.status === "DISABLED"}
                        onClick={() => handleStatusChangeClick(staff)}
                        className="mt-1 h-auto p-0 hover:bg-transparent"
                      >
                        <Badge
                          variant={getStatusVariant(staff.status)}
                          className={
                            staff.status === "ACTIVE"
                              ? "border border-emerald-500 bg-emerald-50 text-emerald-700"
                              : staff.status === "INACTIVE"
                                ? "border border-rose-500 bg-rose-50 text-rose-700"
                                : ""
                          }
                        >
                          {formatLabel(staff.status)}
                        </Badge>
                      </Button>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      #{(pagination.currentPage - 1) * pagination.limit + index + 1}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ================================== */}
          {/* TABLET AND DESKTOP STAFF TABLE */}
          {/* ================================== */}

          <div className="hidden w-full overflow-x-auto md:block">
            <DataTable
              columns={columns}
              data={staffList}
              getRowKey={(staff) => staff._id}
              loading={loading}
              emptyMessage={
                debouncedSearch.length >= 2
                  ? "No staff records match your search."
                  : hasActiveFilters
                    ? "No staff records match the selected filters."
                    : "No staff records found."
              }
            />
          </div>
          {/* ================================== */}
          {/* TABLE FOOTER / PAGINATION */}
          {/* ================================== */}

          <div className="flex flex-col gap-4 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            {/* LEFT: Rows per page */}

            <div className="flex items-center">
              <DataTablePageSize
                value={limit}
                onChange={(value) => {
                  setLimit(value);
                  setPage(1);
                  setSelectedIds([]);
                }}
              />
            </div>

            {/* RIGHT: Pagination */}

            <div className="flex flex-wrap items-center justify-start gap-3 sm:justify-end">
              <DataTablePagination
                currentPage={pagination.currentPage}
                totalPages={Math.max(1, pagination.totalPages)}
                onPageChange={(newPage) => {
                  setPage(newPage);
                  setSelectedIds([]);
                }}
              />
            </div>
          </div>
        </div>
      </div>
      {/* ================================== */}
      {/* ADD / EDIT STAFF DIALOG */}
      {/* ================================== */}

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);

          if (!open) {
            setEditingStaff(null);
          }
        }}
        title={editingStaff ? "Edit Staff" : "Add New Staff"}
        description={
          editingStaff
            ? "Update staff information."
            : "Enter the details to register a new staff member."
        }
        className="sm:max-w-3xl lg:max-w-5xl"
        scrollable
      >
        <StaffForm
          staff={editingStaff}
          saving={saving}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setFormOpen(false);
            setEditingStaff(null);
          }}
        />
      </FormDialog>

      {/* ================================== */}
      {/* STAFF DETAILS DIALOG */}
      {/* ================================== */}

      <FormDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        title="Staff Details"
        description="Complete staff profile and information."
        className="sm:max-w-3xl lg:max-w-5xl"
        scrollable
      >
        {selectedStaff && (
          <StaffDetails
            staff={selectedStaff}
            departments={departments}
            designations={designations}
            onEdit={() => {
              const staff = selectedStaff;

              setDetailsOpen(false);
              setEditingStaff(staff);
              setFormOpen(true);
            }}
            onSendLoginSetupEmail={() => handleSendLoginSetupEmail(selectedStaff)}
            onClose={() => setDetailsOpen(false)}
          />
        )}
      </FormDialog>
      {/* ================================== */}
      {/* STAFF DOCUMENTS DIALOG */}
      {/* ================================== */}

      {documentsOpen && documentsStaff && (
        <StaffDocuments
          staff={documentsStaff}
          onClose={() => {
            setDocumentsOpen(false);
            setDocumentsStaff(null);
          }}
        />
      )}
      {/* DELETE CONFIRMATION */}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={deleteTargetIds.length > 1 ? "Delete Selected Staff" : "Delete Staff"}
        description={
          deleteTargetIds.length > 1
            ? `Are you sure you want to delete ${deleteTargetIds.length} selected staff records? This action will soft-delete these records.`
            : `Are you sure you want to delete ${selectedStaff?.displayName ?? "this staff member"}? This action will soft-delete the staff record.`
        }
        confirmText={
          deleteTargetIds.length > 1 ? `Delete ${deleteTargetIds.length} Staff` : "Delete Staff"
        }
        destructive
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
      {/* STATUS CONFIRMATION */}

      <ConfirmDialog
        open={statusDialogOpen}
        onOpenChange={(open) => {
          setStatusDialogOpen(open);

          if (!open) {
            setStatusTarget(null);
            setNextStatus(null);
          }
        }}
        title={nextStatus === "ACTIVE" ? "Activate Staff" : "Deactivate Staff"}
        description={
          nextStatus === "ACTIVE"
            ? `Are you sure you want to activate ${statusTarget?.displayName ?? "this staff member"}?`
            : `Are you sure you want to deactivate ${statusTarget?.displayName ?? "this staff member"}?`
        }
        confirmText={nextStatus === "ACTIVE" ? "Activate" : "Deactivate"}
        destructive={nextStatus === "INACTIVE"}
        loading={updatingStatus}
        onConfirm={handleStatusConfirm}
      />
    </PageContainer>
  );
}
