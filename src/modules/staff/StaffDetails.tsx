import {
  UserRound,
  BriefcaseBusiness,
  Building2,
  Contact,
  MapPin,
  ShieldCheck,
  CalendarDays,
  Clock,
  Pencil,
  Mail,
  Phone,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import type { Staff, StaffLocationValue } from "./staff.types";
import type { Department } from "@/modules/master/department/department.types";
import type { Role } from "@/modules/master/roles/role.types";

// ==========================================
// 1. Props
// ==========================================

type StaffDetailsProps = {
  staff: Staff;
  departments: Department[];
  designations: Role[];
  onEdit?: () => void;
  onClose?: () => void;
  onSendLoginSetupEmail?: () => void;
};

// ==========================================
// 2. Helper Functions
// ==========================================

const formatDate = (value?: string | null): string => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value?: string | null): string => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatLabel = (value?: string | null): string => {
  if (!value) return "-";

  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
};

const getDepartmentName = (staff: Staff, departments: Department[]): string => {
  const department = staff.departmentId;

  if (!department) return "-";

  if (typeof department !== "string") {
    return department.departmentName || "-";
  }

  return departments.find((item) => item._id === department)?.departmentName || "-";
};

const getDesignationName = (staff: Staff, designations: Role[]): string => {
  const designation = staff.designationId;

  if (!designation) return "-";

  if (typeof designation !== "string") {
    return designation.roleName || "-";
  }

  return designations.find((item) => item._id === designation)?.roleName || "-";
};
const getLocationName = (value?: StaffLocationValue): string => {
  if (!value) return "-";

  if (typeof value === "string") {
    return value;
  }

  return value.name || "-";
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

const getStatusVariant = (
  status: Staff["status"],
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

// ==========================================
// 3. Reusable Detail Item
// ==========================================

type DetailItemProps = {
  label: string;
  value?: string | null;
  icon?: React.ReactNode;
};

function DetailItem({ label, value, icon }: DetailItemProps) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>

      <div className="flex min-w-0 items-start gap-2 text-sm font-medium">
        {icon && <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>}

        <span className="min-w-0 break-words [overflow-wrap:anywhere]">{value?.trim() || "-"}</span>
      </div>
    </div>
  );
}

// ==========================================
// 4. Reusable Detail Section
// ==========================================

type DetailSectionProps = {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
};

function DetailSection({ title, icon, children }: DetailSectionProps) {
  return (
    <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2 border-b pb-3">
        <span className="text-primary">{icon}</span>

        <h3 className="text-sm font-semibold">{title}</h3>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {children}
      </div>
    </section>
  );
}

// ==========================================
// 5. Staff Details Component
// ==========================================

export function StaffDetails({
  staff,
  departments,
  designations,
  onEdit,
  onClose,
  onSendLoginSetupEmail,
}: StaffDetailsProps) {
  const fullName =
    staff.displayName ||
    [staff.firstName, staff.middleName, staff.lastName].filter(Boolean).join(" ");

  const address = staff.address;

  const departmentName = getDepartmentName(staff, departments);
  const designationName = getDesignationName(staff, designations);
  const getReferenceName = (
    value:
      | string
      | {
          _id: string;
          displayName?: string;
          firstName?: string;
          lastName?: string;
          employeeId?: string;
        }
      | null
      | undefined,
  ): string => {
    if (!value) return "-";

    if (typeof value === "string") return value;

    return (
      value.displayName ||
      [value.firstName, value.lastName].filter(Boolean).join(" ") ||
      value.employeeId ||
      "-"
    );
  };
  return (
    <div className="flex h-full min-h-0 min-w-0 w-full flex-col overflow-hidden">
      <div className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-1 pb-4">
        {/* ================================== */}
        {/* STAFF PROFILE HEADER */}
        {/* ================================== */}

        <div className="flex flex-col gap-4 rounded-xl border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary">
              {getInitials(fullName || "Staff")}
            </div>

            <div className="min-w-0 space-y-1">
              <h2 className="break-words text-lg font-semibold">{fullName || "Staff"}</h2>

              <p className="text-sm text-muted-foreground">{staff.employeeId}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant={staff.accountType === "SYSTEM_USER" ? "default" : "outline"}>
                  {formatLabel(staff.accountType)}
                </Badge>

                <Badge variant={getStatusVariant(staff.status)}>{formatLabel(staff.status)}</Badge>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {staff.accountType === "SYSTEM_USER" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!staff.email}
                title={
                  staff.email
                    ? "Login setup email workflow will be available after email integration."
                    : "Add an email address to this staff member first."
                }
                onClick={onSendLoginSetupEmail}
              >
                <Mail className="mr-2 h-4 w-4" />
                Send Login Setup Email
              </Button>
            )}

            {onEdit && (
              <Button type="button" size="sm" onClick={onEdit}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit Staff
              </Button>
            )}
          </div>
        </div>

        {/* ================================== */}
        {/* BASIC INFORMATION */}
        {/* ================================== */}

        <DetailSection title="Basic Information" icon={<UserRound className="h-4 w-4" />}>
          <DetailItem label="First Name" value={staff.firstName} />

          <DetailItem label="Middle Name" value={staff.middleName} />

          <DetailItem label="Last Name" value={staff.lastName} />

          <DetailItem label="Display Name" value={staff.displayName} />

          <DetailItem label="Employee ID" value={staff.employeeId} />

          <DetailItem label="Account Type" value={formatLabel(staff.accountType)} />

          <DetailItem label="Department" value={departmentName} />

          <DetailItem label="Designation" value={designationName} />
        </DetailSection>

        {/* ================================== */}
        {/* EMPLOYMENT INFORMATION */}
        {/* ================================== */}

        <DetailSection
          title="Employment Information"
          icon={<BriefcaseBusiness className="h-4 w-4" />}
        >
          <DetailItem
            label="Joining Date"
            value={formatDate(staff.joiningDate)}
            icon={<CalendarDays className="h-4 w-4" />}
          />

          <DetailItem label="Employment Type" value={formatLabel(staff.employmentType)} />

          <DetailItem label="Employment Status" value={formatLabel(staff.employmentStatus)} />

          <DetailItem label="Reporting To" value={getReferenceName(staff.reportingTo as any)} />

          <DetailItem label="Account Status" value={formatLabel(staff.status)} />
        </DetailSection>

        {/* ================================== */}
        {/* PERSONAL INFORMATION */}
        {/* ================================== */}

        <DetailSection title="Personal Information" icon={<Contact className="h-4 w-4" />}>
          <DetailItem label="Gender" value={formatLabel(staff.gender)} />

          <DetailItem label="Date of Birth" value={formatDate(staff.dateOfBirth)} />

          <DetailItem label="Blood Group" value={formatLabel(staff.bloodGroup)} />
        </DetailSection>

        {/* ================================== */}
        {/* CONTACT INFORMATION */}
        {/* ================================== */}

        <DetailSection title="Contact Information" icon={<Phone className="h-4 w-4" />}>
          <DetailItem
            label="Email Address"
            value={staff.email}
            icon={<Mail className="h-4 w-4" />}
          />

          <DetailItem
            label="Mobile Number"
            value={staff.mobileNumber}
            icon={<Phone className="h-4 w-4" />}
          />
        </DetailSection>

        {/* ================================== */}
        {/* ADDRESS INFORMATION */}
        {/* ================================== */}

        <DetailSection title="Address Information" icon={<MapPin className="h-4 w-4" />}>
          <DetailItem label="Address Line 1" value={address?.line1} />

          <DetailItem label="Address Line 2" value={address?.line2} />

          <DetailItem label="State" value={getLocationName(address?.stateId)} />

          <DetailItem label="District" value={getLocationName(address?.districtId)} />

          <DetailItem label="Taluka" value={getLocationName(address?.talukaId)} />

          <DetailItem label="Pincode" value={address?.pincode} />
        </DetailSection>

        {/* ================================== */}
        {/* SYSTEM ACCESS */}
        {/* ================================== */}

        {staff.accountType === "SYSTEM_USER" && (
          <DetailSection title="System Access" icon={<ShieldCheck className="h-4 w-4" />}>
            <DetailItem label="System Authorization Role" value={formatLabel(staff.role)} />

            <DetailItem
              label="Last Login"
              value={formatDateTime(staff.lastLogin)}
              icon={<Clock className="h-4 w-4" />}
            />

            <DetailItem
              label="Must Change Password"
              value={
                staff.mustChangePassword === undefined
                  ? "-"
                  : staff.mustChangePassword
                    ? "Yes"
                    : "No"
              }
            />
          </DetailSection>
        )}

        {/* ================================== */}
        {/* AUDIT INFORMATION */}
        {/* ================================== */}

        <DetailSection title="Audit Information" icon={<Building2 className="h-4 w-4" />}>
          <DetailItem
            label="Created Date"
            value={formatDateTime(staff.createdAt)}
            icon={<CalendarDays className="h-4 w-4" />}
          />

          <DetailItem
            label="Updated Date"
            value={formatDateTime(staff.updatedAt)}
            icon={<Clock className="h-4 w-4" />}
          />

          <DetailItem label="Created By" value={getReferenceName(staff.createdBy as any)} />

          <DetailItem label="Updated By" value={getReferenceName(staff.updatedBy as any)} />

          {staff.disabledAt && (
            <DetailItem label="Disabled Date" value={formatDateTime(staff.disabledAt)} />
          )}
        </DetailSection>
      </div>
      {/* ================================== */}
      {/* FOOTER */}
      {/* ================================== */}

      <div className="flex shrink-0 justify-end border-t bg-background px-1 py-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
