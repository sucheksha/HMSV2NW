import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { createDepartment, updateDepartment } from "./department.service";
import type { Department } from "./department.types";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useFormDirty } from "@/hooks/useFormDirty";

import { FormActions } from "@/components/common/forms/FormActions";
import {
  FORM_CONTENT,
  FORM_FIELD_WRAPPER,
  FORM_INPUT,
  FORM_TEXTAREA,
} from "@/components/common/forms/form.styles";
import {
  hasValidationErrors,
  scrollToFirstInvalidField,
} from "@/components/common/forms/form.utils";

interface DepartmentFormProps {
  department?: Department | null;
  onSuccess: (savedDepartment: Department, wasCreated: boolean) => void;
  onCancel: () => void;
}

type DepartmentFieldErrors = {
  departmentName?: string;
  departmentCode?: string;
  staffCount?: string;
};

export default function DepartmentForm({ department, onSuccess, onCancel }: DepartmentFormProps) {
  const isEditMode = !!department;
  const formRef = useRef<HTMLFormElement>(null);

  const [departmentName, setDepartmentName] = useState("");
  const [departmentCode, setDepartmentCode] = useState("");
  const [staffCount, setStaffCount] = useState("");
  const [floor, setFloor] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [departmentHead, setDepartmentHead] = useState("");
  const [description, setDescription] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<DepartmentFieldErrors>({});

  // Load existing department when editing, or clear fields when adding.
  useEffect(() => {
    if (department) {
      setDepartmentName(department.departmentName || "");
      setDepartmentCode(department.departmentCode || "");
      setStaffCount(
        department.staffCount !== undefined && department.staffCount !== null
          ? String(department.staffCount)
          : "",
      );
      setFloor(department.floor || "");
      setRoomNumber(department.roomNumber || "");
      setDepartmentHead(department.departmentHead || "");
      setDescription(department.description || "");
    } else {
      setDepartmentName("");
      setDepartmentCode("");
      setStaffCount("");
      setFloor("");
      setRoomNumber("");
      setDepartmentHead("");
      setDescription("");
    }

    setError("");
    setFieldErrors({});
  }, [department]);

  // Initial form values.
  const initialFormData = {
    departmentName: department?.departmentName ?? "",
    departmentCode: department?.departmentCode ?? "",
    staffCount:
      department?.staffCount !== undefined && department?.staffCount !== null
        ? String(department.staffCount)
        : "",
    floor: department?.floor ?? "",
    roomNumber: department?.roomNumber ?? "",
    departmentHead: department?.departmentHead ?? "",
    description: department?.description ?? "",
  };

  // Current form values.
  const currentFormData = {
    departmentName,
    departmentCode,
    staffCount,
    floor,
    roomNumber,
    departmentHead,
    description,
  };

  const isDirty = useFormDirty(initialFormData, currentFormData);

  // Performs the actual create/update operation.
  // Kept separate so the network-error Retry action can reuse it.
  const saveDepartment = async () => {
    try {
      setSaving(true);
      setError("");

      const data = {
        departmentName: departmentName.trim(),
        departmentCode: departmentCode.trim(),
        staffCount: staffCount ? Number(staffCount) : undefined,
        floor: floor.trim() || undefined,
        roomNumber: roomNumber.trim() || undefined,
        departmentHead: departmentHead.trim() || undefined,
        description: description.trim() || undefined,
      };

      if (isEditMode && department) {
        const response = await updateDepartment(department._id, data);

        toast.success("Department updated successfully.");

        onSuccess(response.data, false);
      } else {
        const response = await createDepartment(data);

        toast.success("Department created successfully.");

        onSuccess(response.data, true);
      }
    } catch (error: any) {
      console.error("Failed to save department:", error);

      const status = error?.response?.status;
      const backendMessage = error?.response?.data?.message;

      // Network error.
      if (!error?.response) {
        const message =
          "Unable to connect to the server. Please check your network connection and try again.";

        setError(message);

        toast.error("Unable to connect to the server.", {
          description: "Please check your network connection and try again.",
          action: {
            label: "Retry",
            onClick: () => {
              void saveDepartment();
            },
          },
        });

        return;
      }

      // Permission error.
      if (status === 403) {
        const message = backendMessage || "You don't have permission to perform this action.";

        setError(message);
        toast.error(message);
        return;
      }

      // Validation / bad request.
      if (status === 400 || status === 422) {
        const message = backendMessage || "Please correct the highlighted fields.";

        setError(message);
        toast.error(message);
        return;
      }

      // Conflict - duplicate department name or code.
      if (status === 409) {
        const message = backendMessage || "Department name or code already exists.";

        const normalizedMessage = message.toLowerCase();

        if (normalizedMessage.includes("name")) {
          setFieldErrors((current) => ({
            ...current,
            departmentName: message,
            departmentCode: undefined,
          }));
          setError("");
        } else if (normalizedMessage.includes("code")) {
          setFieldErrors((current) => ({
            ...current,
            departmentCode: message,
            departmentName: undefined,
          }));
          setError("");
        } else {
          setError(message);
          toast.error(message);
        }

        return;
      }

      // Other backend/server errors.
      const message = backendMessage || "Could not save the department. Please try again.";

      setError(message);

      toast.error(message, {
        action: {
          label: "Close",
          onClick: () => {},
        },
      });
    } finally {
      setSaving(false);
    }
  };

  // Handles form submission and field validation.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    // Prevent unnecessary updates when nothing has changed.
    if (!isDirty) {
      return;
    }

    const errors: DepartmentFieldErrors = {};

    if (!departmentName.trim()) {
      errors.departmentName = "Department name is required.";
    }

    if (!departmentCode.trim()) {
      errors.departmentCode = "Department code is required.";
    }

    if (staffCount && Number(staffCount) < 0) {
      errors.staffCount = "Number of staff cannot be negative.";
    } else if (staffCount && !Number.isInteger(Number(staffCount))) {
      errors.staffCount = "Number of staff must be a whole number.";
    }
    setFieldErrors(errors);

    // Scroll to the first invalid field if validation fails.
    if (hasValidationErrors(errors)) {
      scrollToFirstInvalidField(formRef.current);
      return;
    }

    await saveDepartment();
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className={`flex h-full min-h-0 flex-1 flex-col overflow-hidden ${FORM_CONTENT}`}
      noValidate
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          {/* DEPARTMENT NAME */}
          <div className={`${FORM_FIELD_WRAPPER} space-y-1.5`}>
            <Label htmlFor="departmentName">
              Department Name <span className="text-red-500">*</span>
            </Label>

            <Input
              id="departmentName"
              value={departmentName}
              onChange={(event) => {
                setDepartmentName(event.target.value);
                setError("");
                setFieldErrors((current) => ({
                  ...current,
                  departmentName: undefined,
                }));
              }}
              placeholder="e.g. Cardiology"
              disabled={saving}
              aria-invalid={!!fieldErrors.departmentName}
              aria-describedby={fieldErrors.departmentName ? "departmentName-error" : undefined}
              className={`${FORM_INPUT} ${
                fieldErrors.departmentName ? "border-red-500 focus-visible:ring-red-500" : ""
              }`}
            />

            {fieldErrors.departmentName && (
              <p id="departmentName-error" className="text-xs font-medium text-red-600">
                {fieldErrors.departmentName}
              </p>
            )}
          </div>

          {/* DEPARTMENT CODE */}
          <div className={`${FORM_FIELD_WRAPPER} space-y-1.5`}>
            <Label htmlFor="departmentCode">
              Department Code <span className="text-red-500">*</span>
            </Label>

            <Input
              id="departmentCode"
              value={departmentCode}
              onChange={(event) => {
                setDepartmentCode(event.target.value);
                setError("");
                setFieldErrors((current) => ({
                  ...current,
                  departmentCode: undefined,
                }));
              }}
              placeholder="e.g. CARD"
              disabled={saving}
              aria-invalid={!!fieldErrors.departmentCode}
              aria-describedby={fieldErrors.departmentCode ? "departmentCode-error" : undefined}
              className={`${FORM_INPUT} ${
                fieldErrors.departmentCode ? "border-red-500 focus-visible:ring-red-500" : ""
              }`}
            />

            {fieldErrors.departmentCode && (
              <p id="departmentCode-error" className="text-xs font-medium text-red-600">
                {fieldErrors.departmentCode}
              </p>
            )}
          </div>

          {/* STAFF COUNT */}
          <div className={`${FORM_FIELD_WRAPPER} space-y-1.5`}>
            <Label htmlFor="staffCount">
              Number of Staff <span className="text-muted-foreground">(Optional)</span>
            </Label>

            <Input
              id="staffCount"
              type="number"
              min="0"
              step="1"
              value={staffCount}
              onChange={(event) => {
                setStaffCount(event.target.value);
                setFieldErrors((current) => ({
                  ...current,
                  staffCount: undefined,
                }));
              }}
              placeholder="e.g. 25"
              disabled={saving}
              aria-invalid={!!fieldErrors.staffCount}
              aria-describedby={fieldErrors.staffCount ? "staffCount-error" : undefined}
              className={`${FORM_INPUT} ${
                fieldErrors.staffCount ? "border-red-500 focus-visible:ring-red-500" : ""
              }`}
            />

            {fieldErrors.staffCount && (
              <p id="staffCount-error" className="text-xs font-medium text-red-600">
                {fieldErrors.staffCount}
              </p>
            )}
          </div>

          {/* FLOOR */}
          <div className={`${FORM_FIELD_WRAPPER} space-y-1.5`}>
            <Label htmlFor="floor">
              Floor <span className="text-muted-foreground">(Optional)</span>
            </Label>

            <Input
              id="floor"
              value={floor}
              onChange={(event) => setFloor(event.target.value)}
              placeholder="e.g. 2nd Floor"
              disabled={saving}
              className={FORM_INPUT}
            />
          </div>

          {/* ROOM NUMBER */}
          <div className={`${FORM_FIELD_WRAPPER} space-y-1.5`}>
            <Label htmlFor="roomNumber">
              Room Number <span className="text-muted-foreground">(Optional)</span>
            </Label>

            <Input
              id="roomNumber"
              value={roomNumber}
              onChange={(event) => setRoomNumber(event.target.value)}
              placeholder="e.g. 204"
              disabled={saving}
              className={FORM_INPUT}
            />
          </div>

          {/* DEPARTMENT HEAD */}
          <div className={`${FORM_FIELD_WRAPPER} space-y-1.5`}>
            <Label htmlFor="departmentHead">
              Department Head <span className="text-muted-foreground">(Optional)</span>
            </Label>

            <Input
              id="departmentHead"
              value={departmentHead}
              onChange={(event) => setDepartmentHead(event.target.value)}
              placeholder="e.g. Dr. Ravi Kumar"
              disabled={saving}
              className={FORM_INPUT}
            />
          </div>

          {/* DESCRIPTION */}
          <div className={`${FORM_FIELD_WRAPPER} space-y-1.5 sm:col-span-2`}>
            <Label htmlFor="description">
              Description <span className="text-muted-foreground">(Optional)</span>
            </Label>

            <textarea
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Brief description of this department..."
              disabled={saving}
              rows={4}
              className={`${FORM_TEXTAREA} min-h-24 rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50`}
            />
          </div>
        </div>

        {/* GENERAL ERROR */}
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </div>
        )}
      </div>
      {/* COMMON FORM ACTIONS */}
      <FormActions
        isEditMode={isEditMode}
        isDirty={isDirty}
        saving={saving}
        onCancel={onCancel}
        submitLabel="Save Department"
        editLabel="Update Department"
      />
    </form>
  );
}
