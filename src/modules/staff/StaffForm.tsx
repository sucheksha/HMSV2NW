import { useEffect, useRef, useState } from "react";
import { SearchableSelect } from "@/components/common/forms/SearchableSelect";
import { FormActions } from "@/components/common/forms/FormActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFormDirty } from "@/hooks/useFormDirty";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  hasValidationErrors,
  scrollToFirstInvalidField,
} from "@/components/common/forms/form.utils";

import { getDepartments } from "@/modules/master/department/department.service";
import { getRoles } from "@/modules/master/roles/role.service";

import type { Department } from "@/modules/master/department/department.types";
import type { Role } from "@/modules/master/roles/role.types";

import type {
  Staff,
  StaffAccountType,
  StaffStatus,
  StaffSystemRole,
  EmploymentType,
  EmploymentStatus,
  StaffGender,
  StaffBloodGroup,
  CreateStaffRequest,
  UpdateStaffRequest,
  StaffAddress,
} from "./staff.types";

// ==========================================
// 1. Props and Form Types
// ==========================================

type StaffFormProps = {
  staff?: Staff | null;
  saving: boolean;
  onSubmit: (data: CreateStaffRequest | UpdateStaffRequest) => void;
  onCancel: () => void;
};

type FormErrors = {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  displayName?: string;
  email?: string;
  mobileNumber?: string;
  password?: string;
  role?: string;
  dateOfBirth?: string;
  joiningDate?: string;
};

// ==========================================
// 2. Dropdown Options
// ==========================================

const SYSTEM_ROLES: { value: StaffSystemRole; label: string }[] = [
  { value: "DOCTOR", label: "Doctor" },
  { value: "NURSE", label: "Nurse" },
  { value: "RECEPTIONIST", label: "Receptionist" },
  { value: "LAB_TECHNICIAN", label: "Lab Technician" },
  { value: "PHARMACIST", label: "Pharmacist" },
  { value: "ACCOUNTANT", label: "Accountant" },
  { value: "RADIOLOGIST", label: "Radiologist" },
  { value: "ADMIN_STAFF", label: "Admin Staff" },
  { value: "SECURITY", label: "Security" },
];

const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: "FULL_TIME", label: "Full Time" },
  { value: "PART_TIME", label: "Part Time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "VISITING", label: "Visiting" },
  { value: "TRAINEE", label: "Trainee" },
];

const EMPLOYMENT_STATUSES: { value: EmploymentStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "ON_LEAVE", label: "On Leave" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "RESIGNED", label: "Resigned" },
  { value: "TERMINATED", label: "Terminated" },
  { value: "RETIRED", label: "Retired" },
];

const GENDERS: { value: StaffGender; label: string }[] = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

const BLOOD_GROUPS: { value: StaffBloodGroup; label: string }[] = [
  { value: "A_POSITIVE", label: "A+" },
  { value: "A_NEGATIVE", label: "A-" },
  { value: "B_POSITIVE", label: "B+" },
  { value: "B_NEGATIVE", label: "B-" },
  { value: "AB_POSITIVE", label: "AB+" },
  { value: "AB_NEGATIVE", label: "AB-" },
  { value: "O_POSITIVE", label: "O+" },
  { value: "O_NEGATIVE", label: "O-" },
];

// ==========================================
// 3. Helper Functions
// ==========================================

const toDateInputValue = (value?: string | null): string => {
  if (!value) return "";

  return value.slice(0, 10);
};

// Accept undefined because staff?.departmentId
// and staff?.designationId can be undefined.

type StaffReference = Staff["departmentId"] | Staff["designationId"] | undefined;

const getReferenceId = (value: StaffReference): string => {
  if (!value) return "";

  if (typeof value === "string") {
    return value;
  }

  return value._id;
};

const SectionHeading = ({ children }: { children: string }) => (
  <div className="border-b pb-2">
    <h3 className="text-base font-semibold">{children}</h3>
  </div>
);

const today = () => new Date().toISOString().slice(0, 10);

// ==========================================
// 4. Staff Form
// ==========================================

export function StaffForm({ staff, saving, onSubmit, onCancel }: StaffFormProps) {
  const isEditMode = Boolean(staff);

  // ==========================================
  // Account Information
  // ==========================================

  const [accountType, setAccountType] = useState<StaffAccountType>("SYSTEM_USER");

  const [password, setPassword] = useState("");

  const [systemRole, setSystemRole] = useState<StaffSystemRole | "">("");

  const [status, setStatus] = useState<StaffStatus>("ACTIVE");

  // ==========================================
  // Basic Information
  // ==========================================

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [displayName, setDisplayName] = useState("");

  // ==========================================
  // Department and Designation
  // ==========================================

  const [departmentId, setDepartmentId] = useState("");
  const [designationId, setDesignationId] = useState("");

  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);

  const [loadingMasters, setLoadingMasters] = useState(true);
  const [masterError, setMasterError] = useState("");

  // ==========================================
  // Employment Information
  // ==========================================

  const [joiningDate, setJoiningDate] = useState("");

  const [employmentType, setEmploymentType] = useState<EmploymentType | "">("FULL_TIME");

  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>("ACTIVE");

  // ==========================================
  // Personal Information
  // ==========================================

  const [gender, setGender] = useState<StaffGender | "">("");

  const [dateOfBirth, setDateOfBirth] = useState("");

  const [bloodGroup, setBloodGroup] = useState<StaffBloodGroup | "">("");

  // ==========================================
  // Contact Information
  // ==========================================

  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");

  // ==========================================
  // Address Information
  // ==========================================

  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [pincode, setPincode] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [formReady, setFormReady] = useState(!staff);
  const formRef = useRef<HTMLFormElement>(null);
  // ==========================================
  // 5. Initial Form Values
  // ==========================================

  const initialFormData = {
    accountType: staff?.accountType ?? "SYSTEM_USER",

    firstName: staff?.firstName ?? "",
    middleName: staff?.middleName ?? "",
    lastName: staff?.lastName ?? "",
    displayName: staff?.displayName ?? "",

    departmentId: getReferenceId(staff?.departmentId),
    designationId: getReferenceId(staff?.designationId),

    joiningDate: toDateInputValue(staff?.joiningDate),
    employmentType: staff?.employmentType ?? "FULL_TIME",
    employmentStatus: staff?.employmentStatus ?? "ACTIVE",

    gender: staff?.gender ?? "",
    dateOfBirth: toDateInputValue(staff?.dateOfBirth),
    bloodGroup: staff?.bloodGroup ?? "",

    email: staff?.email ?? "",
    mobileNumber: staff?.mobileNumber ?? "",

    line1: staff?.address?.line1 ?? "",
    line2: staff?.address?.line2 ?? "",
    pincode: staff?.address?.pincode ?? "",

    systemRole: staff?.role ?? "",
    status: staff?.status ?? "ACTIVE",
  };

  const currentFormData = {
    accountType,

    firstName,
    middleName,
    lastName,
    displayName,

    departmentId,
    designationId,

    joiningDate,
    employmentType: employmentType || "FULL_TIME",
    employmentStatus,

    gender,
    dateOfBirth,
    bloodGroup,

    email,
    mobileNumber,

    line1,
    line2,
    pincode,

    systemRole,
    status,
  };

  // No hook required here.
  // Compare initial and current values directly.
  const isDirty = useFormDirty(initialFormData, currentFormData);

  const requiredFieldsComplete =
    firstName.trim().length >= 2 &&
    lastName.trim().length > 0 &&
    displayName.trim().length >= 2 &&
    (accountType !== "SYSTEM_USER" ||
      ((email.trim().length > 0 || mobileNumber.trim().length > 0) &&
        Boolean(systemRole) &&
        (isEditMode || password.length >= 8)));

  // ==========================================
  // 6. Load Department and Role Masters
  // ==========================================

  useEffect(() => {
    let mounted = true;

    const loadMasters = async () => {
      setLoadingMasters(true);
      setMasterError("");

      try {
        const [departmentData, roleResponse] = await Promise.all([
          getDepartments(),

          getRoles({
            page: 1,
            limit: 100,
            sortBy: "roleName",
            sortOrder: "asc",
          }),
        ]);

        if (!mounted) return;

        const currentDepartmentId = getReferenceId(staff?.departmentId);
        const currentDesignationId = getReferenceId(staff?.designationId);

        // Show active departments.
        // Retain an existing inactive department for edit mode.

        setDepartments(
          departmentData.filter(
            (department) =>
              department.status === "ACTIVE" || department._id === currentDepartmentId,
          ),
        );

        // Show active designations.
        // Retain an existing inactive designation for edit mode.

        setRoles(
          roleResponse.data.roles.filter(
            (role) => role.status === "ACTIVE" || role._id === currentDesignationId,
          ),
        );
      } catch {
        if (mounted) {
          setMasterError(
            "Unable to load departments and designations. Please refresh and try again.",
          );
        }
      } finally {
        if (mounted) {
          setLoadingMasters(false);
        }
      }
    };

    void loadMasters();

    return () => {
      mounted = false;
    };
  }, [staff]);

  // ==========================================
  // 7. Populate Form During Edit
  // ==========================================

  useEffect(() => {
    setFormReady(false);
    setAccountType(staff?.accountType ?? "SYSTEM_USER");

    setFirstName(staff?.firstName ?? "");
    setMiddleName(staff?.middleName ?? "");
    setLastName(staff?.lastName ?? "");
    setDisplayName(staff?.displayName ?? "");

    setDepartmentId(getReferenceId(staff?.departmentId));
    setDesignationId(getReferenceId(staff?.designationId));

    setJoiningDate(toDateInputValue(staff?.joiningDate));

    setEmploymentType(staff?.employmentType ?? "FULL_TIME");

    setEmploymentStatus(staff?.employmentStatus ?? "ACTIVE");

    setGender(staff?.gender ?? "");

    setDateOfBirth(toDateInputValue(staff?.dateOfBirth));

    setBloodGroup(staff?.bloodGroup ?? "");

    setEmail(staff?.email ?? "");
    setMobileNumber(staff?.mobileNumber ?? "");

    setLine1(staff?.address?.line1 ?? "");
    setLine2(staff?.address?.line2 ?? "");
    setPincode(staff?.address?.pincode ?? "");

    setSystemRole(staff?.role ?? "");
    setStatus(staff?.status ?? "ACTIVE");

    setPassword("");
    setErrors({});
    setFormReady(true);
  }, [staff]);

  // ==========================================
  // Scroll to First Invalid Field
  // ==========================================
useEffect(() => {
  if (!hasValidationErrors(errors)) return;

  return scrollToFirstInvalidField(formRef.current);
}, [errors]);

  // ==========================================
  // 8. Form Validation
  // ==========================================

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    const trimmedFirstName = firstName.trim();
    const trimmedMiddleName = middleName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedDisplayName = displayName.trim();

    // First Name

    if (!trimmedFirstName) {
      newErrors.firstName = "First name is required.";
    } else if (trimmedFirstName.length < 2) {
      newErrors.firstName = "First name must be at least 2 characters.";
    } else if (trimmedFirstName.length > 100) {
      newErrors.firstName = "First name cannot exceed 100 characters.";
    }

    // Middle Name

    if (trimmedMiddleName.length > 100) {
      newErrors.middleName = "Middle name cannot exceed 100 characters.";
    }

    // Last Name

    if (!trimmedLastName) {
      newErrors.lastName = "Last name is required.";
    } else if (trimmedLastName.length > 100) {
      newErrors.lastName = "Last name cannot exceed 100 characters.";
    }

    // Display Name

    if (!trimmedDisplayName) {
      newErrors.displayName = "Display name is required.";
    } else if (trimmedDisplayName.length < 2 || trimmedDisplayName.length > 150) {
      newErrors.displayName = "Display name must contain 2 to 150 characters.";
    }

    // Email

    if (email.trim().length > 254) {
      newErrors.email = "Email cannot exceed 254 characters.";
    } else if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    // Mobile

    if (mobileNumber.trim().length > 25) {
      newErrors.mobileNumber = "Mobile number cannot exceed 25 characters.";
    } else if (mobileNumber.trim() && !/^\+?[\d\s().-]+$/.test(mobileNumber.trim())) {
      newErrors.mobileNumber = "Please enter a valid mobile number.";
    }

    // SYSTEM_USER requires email or mobile.

    if (accountType === "SYSTEM_USER" && !email.trim() && !mobileNumber.trim()) {
      newErrors.email = "A system user must have an email or mobile number.";

      newErrors.mobileNumber = "An email or mobile number is required.";
    }

    // Password required only during SYSTEM_USER creation.

    if (accountType === "SYSTEM_USER" && !isEditMode) {
      if (!password) {
        newErrors.password = "Password is required.";
      } else if (password.length < 8) {
        newErrors.password = "Password must be at least 8 characters.";
      } else if (password.length > 128) {
        newErrors.password = "Password cannot exceed 128 characters.";
      }
    }

    // System role required for SYSTEM_USER.

    if (accountType === "SYSTEM_USER" && !systemRole) {
      newErrors.role = "System authorization role is required.";
    }

    // Date validation

    if (dateOfBirth && dateOfBirth > today()) {
      newErrors.dateOfBirth = "Date of birth cannot be in the future.";
    }

    if (joiningDate && joiningDate > today()) {
      newErrors.joiningDate = "Joining date cannot be in the future.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ==========================================
  // 9. Form Submission
  // ==========================================

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving || (isEditMode && !isDirty) || !validateForm()) {
      return;
    }

    // Preserve existing address references.
    // These must not be lost when only address lines change.

    const address: StaffAddress = {
      line1: line1.trim(),
      line2: line2.trim(),
      pincode: pincode.trim(),

      ...(staff?.address?.stateId ? { stateId: staff.address.stateId } : {}),

      ...(staff?.address?.districtId ? { districtId: staff.address.districtId } : {}),

      ...(staff?.address?.talukaId ? { talukaId: staff.address.talukaId } : {}),
    };

    const commonData = {
      firstName: firstName.trim(),
      middleName: middleName.trim() || null,
      lastName: lastName.trim(),
      displayName: displayName.trim(),

      departmentId: departmentId || null,
      designationId: designationId || null,

      joiningDate: joiningDate || null,
      employmentType: employmentType || null,
      employmentStatus,

      gender: gender || null,
      dateOfBirth: dateOfBirth || null,
      bloodGroup: bloodGroup || null,

      email: email.trim() || null,
      mobileNumber: mobileNumber.trim() || null,

      address,
    };

    // --------------------------------------
    // UPDATE STAFF
    // --------------------------------------

    if (staff) {
      const updateData: UpdateStaffRequest = {
        ...commonData,
      };

      // Only send status when it has actually changed.
      // DISABLED is not accepted by update validation.

      if (status !== staff.status && status !== "DISABLED") {
        updateData.status = status;
      }

      // Update system role only for SYSTEM_USER.

      if (accountType === "SYSTEM_USER" && systemRole) {
        updateData.role = systemRole;
      }

      onSubmit(updateData);
      return;
    }

    // --------------------------------------
    // CREATE SYSTEM USER
    // --------------------------------------

    if (accountType === "SYSTEM_USER") {
      const createData: CreateStaffRequest = {
        ...commonData,
        accountType: "SYSTEM_USER",
        password,
        role: systemRole as StaffSystemRole,
      };

      onSubmit(createData);
      return;
    }

    // --------------------------------------
    // CREATE EMPLOYEE ONLY
    // --------------------------------------

    const createData: CreateStaffRequest = {
      ...commonData,
      accountType: "EMPLOYEE_ONLY",
    };

    onSubmit(createData);
  };

  // ==========================================
  // 10. Error Renderer
  // ==========================================

  const renderError = (message?: string) =>
    message ? (
      <p className="text-sm text-destructive" role="alert">
        {message}
      </p>
    ) : null;

  // ==========================================
  // 11. Form UI
  // ==========================================

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex h-full min-h-0 min-w-0 max-w-full flex-col overflow-hidden"
      noValidate
    >
      <div className="min-h-0 min-w-0 max-w-full flex-1 space-y-6 overflow-y-auto overscroll-contain px-6 py-5">
        {/* ACCOUNT INFORMATION */}

        <section className="space-y-4">
          <SectionHeading>Account Information</SectionHeading>

          {isEditMode && staff && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Employee ID</label>

              <Input value={staff.employeeId} disabled />

              <p className="text-xs text-muted-foreground">
                Employee ID is generated automatically and cannot be edited.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Account Type <span className="text-destructive">*</span>
            </label>

            <Select
              value={accountType}
              onValueChange={(value) => setAccountType(value as StaffAccountType)}
              disabled={saving || isEditMode}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select account type" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="SYSTEM_USER">System User</SelectItem>
                <SelectItem value="EMPLOYEE_ONLY">Employee Only</SelectItem>
              </SelectContent>
            </Select>

            <p className="text-xs text-muted-foreground">
              System Users can log in to HMS. Employee Only records do not have login access.
            </p>
          </div>
        </section>

        {/* BASIC INFORMATION */}

        <section className="space-y-4">
          <SectionHeading>Basic Information</SectionHeading>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                First Name <span className="text-destructive">*</span>
              </label>

              <Input
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                placeholder="Enter first name"
                maxLength={100}
                disabled={saving}
                aria-invalid={Boolean(errors.firstName)}
              />

              {renderError(errors.firstName)}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Middle Name</label>

              <Input
                value={middleName}
                onChange={(event) => setMiddleName(event.target.value)}
                placeholder="Enter middle name"
                maxLength={100}
                disabled={saving}
                aria-invalid={Boolean(errors.middleName)}
              />

              {renderError(errors.middleName)}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Last Name <span className="text-destructive">*</span>
              </label>

              <Input
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                placeholder="Enter last name"
                maxLength={100}
                disabled={saving}
                aria-invalid={Boolean(errors.lastName)}
              />

              {renderError(errors.lastName)}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Display Name <span className="text-destructive">*</span>
              </label>

              <Input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Enter display name"
                maxLength={150}
                disabled={saving}
                aria-invalid={Boolean(errors.displayName)}
              />

              {renderError(errors.displayName)}
            </div>
          </div>
        </section>

        {/* DEPARTMENT AND DESIGNATION */}

        <section className="space-y-4">
          <SectionHeading>Department & Designation</SectionHeading>

          {masterError && <p className="text-sm text-destructive">{masterError}</p>}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Department</label>
              <SearchableSelect
                value={departmentId || "none"}
                onValueChange={(value) => setDepartmentId(value === "none" ? "" : value)}
                placeholder="Select department"
                searchPlaceholder="Search department..."
                emptyMessage="No department found."
                disabled={saving || loadingMasters}
                options={[
                  {
                    value: "none",
                    label: "No Department",
                  },
                  ...departments.map((department) => ({
                    value: department._id,
                    label:
                      department.departmentName +
                      (department.status !== "ACTIVE" ? " (Inactive)" : ""),
                    disabled: department.status !== "ACTIVE",
                  })),
                ]}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Designation</label>
              <SearchableSelect
                value={designationId || "none"}
                onValueChange={(value) => setDesignationId(value === "none" ? "" : value)}
                placeholder="Select designation"
                searchPlaceholder="Search designation..."
                emptyMessage="No designation found."
                disabled={saving || loadingMasters}
                options={[
                  {
                    value: "none",
                    label: "No Designation",
                  },
                  ...roles.map((role) => ({
                    value: role._id,
                    label: role.roleName + (role.status !== "ACTIVE" ? " (Inactive)" : ""),
                    disabled: role.status !== "ACTIVE",
                  })),
                ]}
              />
            </div>
          </div>

          {loadingMasters && (
            <p className="text-xs text-muted-foreground">Loading departments and designations...</p>
          )}
        </section>

        {/* EMPLOYMENT INFORMATION */}

        <section className="space-y-4">
          <SectionHeading>Employment Information</SectionHeading>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Joining Date</label>

              <Input
                type="date"
                value={joiningDate}
                max={today()}
                onChange={(event) => setJoiningDate(event.target.value)}
                disabled={saving}
                aria-invalid={Boolean(errors.joiningDate)}
              />

              {renderError(errors.joiningDate)}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Employment Type</label>

              <Select
                value={employmentType || "none"}
                onValueChange={(value) =>
                  setEmploymentType(value === "none" ? "" : (value as EmploymentType))
                }
                disabled={saving}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select employment type" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="none">Not specified</SelectItem>

                  {EMPLOYMENT_TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Employment Status</label>

              <Select
                value={employmentStatus}
                onValueChange={(value) => setEmploymentStatus(value as EmploymentStatus)}
                disabled={saving}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select employment status" />
                </SelectTrigger>

                <SelectContent>
                  {EMPLOYMENT_STATUSES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {isEditMode && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Account Status</label>

                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving || status === "DISABLED"}
                    onClick={() => {
                      setStatus(status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
                    }}
                    className={
                      status === "ACTIVE"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : status === "INACTIVE"
                          ? "border-rose-500 bg-rose-50 text-rose-700 hover:bg-rose-100"
                          : ""
                    }
                  >
                    {status === "ACTIVE"
                      ? "● Active — Click to Deactivate"
                      : status === "INACTIVE"
                        ? "● Inactive — Click to Activate"
                        : "● Disabled"}
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                  {status === "ACTIVE"
                    ? "This staff member currently has an active account."
                    : status === "INACTIVE"
                      ? "This staff member is inactive. Click the button to activate."
                      : "Disabled accounts require a separate administrative workflow."}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* PERSONAL INFORMATION */}

        <section className="space-y-4">
          <SectionHeading>Personal Information</SectionHeading>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Gender</label>

              <Select
                value={gender || "none"}
                onValueChange={(value) => setGender(value === "none" ? "" : (value as StaffGender))}
                disabled={saving}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="none">Not specified</SelectItem>

                  {GENDERS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Date of Birth</label>

              <Input
                type="date"
                value={dateOfBirth}
                max={today()}
                onChange={(event) => setDateOfBirth(event.target.value)}
                disabled={saving}
                aria-invalid={Boolean(errors.dateOfBirth)}
              />

              {renderError(errors.dateOfBirth)}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Blood Group</label>

              <Select
                value={bloodGroup || "none"}
                onValueChange={(value) =>
                  setBloodGroup(value === "none" ? "" : (value as StaffBloodGroup))
                }
                disabled={saving}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select blood group" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="none">Not specified</SelectItem>

                  {BLOOD_GROUPS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

        {/* CONTACT INFORMATION */}

        <section className="space-y-4">
          <SectionHeading>Contact Information</SectionHeading>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Address</label>

              <Input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="example@hospital.com"
                maxLength={254}
                disabled={saving}
                aria-invalid={Boolean(errors.email)}
              />

              {renderError(errors.email)}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Mobile Number</label>

              <Input
                type="tel"
                value={mobileNumber}
                onChange={(event) => setMobileNumber(event.target.value)}
                placeholder="+91 9876543210"
                maxLength={25}
                disabled={saving}
                aria-invalid={Boolean(errors.mobileNumber)}
              />

              {renderError(errors.mobileNumber)}
            </div>

            {accountType === "SYSTEM_USER" && (
              <p className="text-xs text-muted-foreground sm:col-span-2">
                At least one of email or mobile number is required for a system user.
              </p>
            )}
          </div>
        </section>

        {/* ADDRESS INFORMATION */}

        <section className="space-y-4">
          <SectionHeading>Address Information</SectionHeading>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Address Line 1</label>

              <Input
                value={line1}
                onChange={(event) => setLine1(event.target.value)}
                placeholder="House number, street, area"
                maxLength={150}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Address Line 2</label>

              <Input
                value={line2}
                onChange={(event) => setLine2(event.target.value)}
                placeholder="Landmark, locality"
                maxLength={150}
                disabled={saving}
              />
            </div>

            <div className="max-w-sm space-y-2">
              <label className="text-sm font-medium">Pincode</label>

              <Input
                value={pincode}
                onChange={(event) => setPincode(event.target.value)}
                placeholder="Enter pincode"
                maxLength={15}
                disabled={saving}
              />
            </div>
          </div>
        </section>

        {/* SYSTEM ACCESS */}

        {accountType === "SYSTEM_USER" && (
          <section className="space-y-4">
            <SectionHeading>System Access</SectionHeading>

            {!isEditMode && (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Password <span className="text-destructive">*</span>
                </label>

                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter initial password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  disabled={saving}
                  aria-invalid={Boolean(errors.password)}
                />

                {renderError(errors.password)}

                <p className="text-xs text-muted-foreground">
                  Password must contain at least 8 characters.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium">
                System Authorization Role
                <span className="text-destructive"> *</span>
              </label>

              <Select
                value={systemRole || "none"}
                onValueChange={(value) =>
                  setSystemRole(value === "none" ? "" : (value as StaffSystemRole))
                }
                disabled={saving}
              >
                <SelectTrigger aria-invalid={Boolean(errors.role)}>
                  <SelectValue placeholder="Select system role" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="none">Select system role</SelectItem>

                  {SYSTEM_ROLES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {renderError(errors.role)}

              <p className="text-xs text-muted-foreground">
                System authorization controls HMS access permissions. It is separate from the staff
                designation.
              </p>
            </div>
          </section>
        )}
      </div>
      {/* FORM ACTIONS */}
      <FormActions
        isEditMode={isEditMode}
        isDirty={isDirty}
        saving={saving}
        loading={loadingMasters || !formReady}
        onCancel={onCancel}
        submitLabel="Create Staff"
        editLabel="Update Staff"
      />
    </form>
  );
}
