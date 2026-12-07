
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useFormDirty } from "@/hooks/useFormDirty";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { FormActions } from "@/components/common/forms/FormActions";
import {
  SearchableSelect,
  type SearchableOption,
} from "@/components/common/forms/SearchableSelect";

import {
  FORM_FIELD_WRAPPER,
  FORM_TEXTAREA,
} from "@/components/common/forms/form.styles";

import {
  hasValidationErrors,
  scrollToFirstInvalidField,
} from "@/components/common/forms/form.utils";

import { createDiagnosis, updateDiagnosis } from "./diagnosis.service";

import type {
  Diagnosis,
  CreateDiagnosisRequest,
  UpdateDiagnosisRequest,
} from "./diagnosis.types";

type DiagnosisFormProps = {
  diagnosis?: Diagnosis | null;
  onSuccess: () => void;
  onCancel: () => void;
  categoryOptions?: SearchableOption[];
  typeOptions?: SearchableOption[];
};

type FormErrors = {
  diagnosisName?: string;
  diagnosisCode?: string;
  diagnosisCategory?: string;
  diagnosisType?: string;
  icdCode?: string;
  icdVersion?: string;
  shortName?: string;
  description?: string;
};

const getErrorMessage = (error: unknown): string => {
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

    if (response?.data?.message) return response.data.message;

    if (response?.data?.errors?.length) {
      return response.data.errors.join(", ");
    }
  }

  if (error instanceof Error) return error.message;

  return "Something went wrong. Please try again.";
};

export function DiagnosisForm({
  diagnosis,
  onSuccess,
  onCancel,
  categoryOptions = [],
  typeOptions = [],
}: DiagnosisFormProps) {
  const isEditMode = Boolean(diagnosis);
  const formRef = useRef<HTMLFormElement | null>(null);

  const [diagnosisName, setDiagnosisName] = useState("");
  const [diagnosisCode, setDiagnosisCode] = useState("");
  const [diagnosisCategory, setDiagnosisCategory] = useState("");
  const [diagnosisType, setDiagnosisType] = useState("");
  const [icdCode, setIcdCode] = useState("");
  const [icdVersion, setIcdVersion] = useState("");
  const [shortName, setShortName] = useState("");
  const [description, setDescription] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const initialFormData = {
    diagnosisName: diagnosis?.diagnosisName ?? "",
    diagnosisCode: diagnosis?.diagnosisCode ?? "",
    diagnosisCategory: diagnosis?.diagnosisCategory ?? "",
    diagnosisType: diagnosis?.diagnosisType ?? "",
    icdCode: diagnosis?.icdCode ?? "",
    icdVersion: diagnosis?.icdVersion ?? "",
    shortName: diagnosis?.shortName ?? "",
    description: diagnosis?.description ?? "",
  };

  const currentFormData = {
    diagnosisName,
    diagnosisCode,
    diagnosisCategory,
    diagnosisType,
    icdCode,
    icdVersion,
    shortName,
    description,
  };

  const isDirty = useFormDirty(initialFormData, currentFormData);

  // Scroll to the first invalid field after validation errors render.
  useEffect(() => {
    if (!hasValidationErrors(errors)) return;

    return scrollToFirstInvalidField(formRef.current);
  }, [errors]);

  useEffect(() => {
    setDiagnosisName(diagnosis?.diagnosisName ?? "");
    setDiagnosisCode(diagnosis?.diagnosisCode ?? "");
    setDiagnosisCategory(diagnosis?.diagnosisCategory ?? "");
    setDiagnosisType(diagnosis?.diagnosisType ?? "");
    setIcdCode(diagnosis?.icdCode ?? "");
    setIcdVersion(diagnosis?.icdVersion ?? "");
    setShortName(diagnosis?.shortName ?? "");
    setDescription(diagnosis?.description ?? "");
    setErrors({});
  }, [diagnosis]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    const trimmedName = diagnosisName.trim();
    const trimmedCode = diagnosisCode.trim();

    if (!trimmedName) {
      newErrors.diagnosisName = "Please enter the diagnosis name.";
    } else if (trimmedName.length < 2) {
      newErrors.diagnosisName = "Diagnosis name must be at least 2 characters.";
    } else if (trimmedName.length > 150) {
      newErrors.diagnosisName = "Diagnosis name cannot exceed 150 characters.";
    }

    if (!trimmedCode) {
      newErrors.diagnosisCode = "Please enter the diagnosis code.";
    } else if (trimmedCode.length < 2) {
      newErrors.diagnosisCode = "Diagnosis code must be at least 2 characters.";
    } else if (trimmedCode.length > 30) {
      newErrors.diagnosisCode = "Diagnosis code cannot exceed 30 characters.";
    }

    if (diagnosisCategory.trim().length > 100) {
      newErrors.diagnosisCategory = "Diagnosis category cannot exceed 100 characters.";
    }

    if (diagnosisType.trim().length > 100) {
      newErrors.diagnosisType = "Diagnosis type cannot exceed 100 characters.";
    }

    if (icdCode.trim().length > 30) {
      newErrors.icdCode = "ICD code cannot exceed 30 characters.";
    }

    if (icdVersion.trim().length > 30) {
      newErrors.icdVersion = "ICD version cannot exceed 30 characters.";
    }

    if (shortName.trim().length > 100) {
      newErrors.shortName = "Short name cannot exceed 100 characters.";
    }

    if (description.trim().length > 500) {
      newErrors.description = "Description cannot exceed 500 characters.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Validate BEFORE checking dirty state.
    // This allows a completely empty Add form to show required errors.
    if (!validateForm()) return;

    if (isEditMode && !isDirty) return;

    setSaving(true);

    try {
      if (isEditMode && diagnosis) {
        const updateData: UpdateDiagnosisRequest = {
          diagnosisName: diagnosisName.trim(),
          diagnosisCode: diagnosisCode.trim().toUpperCase(),
          diagnosisCategory: diagnosisCategory.trim() || null,
          diagnosisType: diagnosisType.trim() || null,
          icdCode: icdCode.trim() ? icdCode.trim().toUpperCase() : null,
          icdVersion: icdVersion.trim() || null,
          shortName: shortName.trim() || null,
          description: description.trim() || null,
        };

        await updateDiagnosis(diagnosis._id, updateData);
        toast.success("Diagnosis updated successfully.");
      } else {
        const createData: CreateDiagnosisRequest = {
          diagnosisName: diagnosisName.trim(),
          diagnosisCode: diagnosisCode.trim().toUpperCase(),
          diagnosisCategory: diagnosisCategory.trim() || null,
          diagnosisType: diagnosisType.trim() || null,
          icdCode: icdCode.trim() ? icdCode.trim().toUpperCase() : null,
          icdVersion: icdVersion.trim() || null,
          shortName: shortName.trim() || null,
          description: description.trim() || null,
        };

        await createDiagnosis(createData);
        toast.success("Diagnosis created successfully.");
      }

      onSuccess();
    } catch (error: unknown) {
      const message = getErrorMessage(error);

      if (typeof error === "object" && error !== null && "response" in error) {
        const response = (
          error as { response?: { status?: number } }
        ).response;

        if (response?.status === 409) {
          toast.error("Diagnosis code already exists in this hospital.");
          setErrors({
            diagnosisCode: "This diagnosis code already exists.",
          });
          return;
        }

        if (response?.status === 403) {
          toast.error("You do not have permission to manage diagnoses.");
          return;
        }

        if (response?.status === 400 || response?.status === 422) {
          toast.error(message);
          return;
        }
      }

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const updateField = <K extends keyof FormErrors>(
    field: K,
    setter: (value: string) => void,
    value: string,
  ) => {
    setter(value);
    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      noValidate
    >
      {/* SCROLLABLE FORM BODY */}
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-5 py-5 sm:px-6">
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          {/* DIAGNOSIS NAME */}
          <div className={FORM_FIELD_WRAPPER}>
            <label htmlFor="diagnosisName" className="text-sm font-medium">
              Diagnosis Name <span className="text-destructive">*</span>
            </label>

            <Input
              id="diagnosisName"
              value={diagnosisName}
              onChange={(event) =>
                updateField("diagnosisName", setDiagnosisName, event.target.value)
              }
              placeholder="Enter diagnosis name"
              disabled={saving}
              required
              aria-invalid={Boolean(errors.diagnosisName)}
              aria-describedby={errors.diagnosisName ? "diagnosisName-error" : undefined}
              className="mt-2"
            />

            {errors.diagnosisName && (
              <p id="diagnosisName-error" className="mt-1 text-sm text-destructive">
                {errors.diagnosisName}
              </p>
            )}
          </div>

          {/* DIAGNOSIS CODE */}
          <div className={FORM_FIELD_WRAPPER}>
            <label htmlFor="diagnosisCode" className="text-sm font-medium">
              Diagnosis Code <span className="text-destructive">*</span>
            </label>

            <Input
              id="diagnosisCode"
              value={diagnosisCode}
              onChange={(event) =>
                updateField(
                  "diagnosisCode",
                  setDiagnosisCode,
                  event.target.value.toUpperCase(),
                )
              }
              placeholder="Enter diagnosis code"
              disabled={saving}
              required
              aria-invalid={Boolean(errors.diagnosisCode)}
              aria-describedby={errors.diagnosisCode ? "diagnosisCode-error" : undefined}
              className="mt-2"
            />

            {errors.diagnosisCode && (
              <p id="diagnosisCode-error" className="mt-1 text-sm text-destructive">
                {errors.diagnosisCode}
              </p>
            )}
          </div>

          {/* CATEGORY */}
          <div className={FORM_FIELD_WRAPPER}>
            <label className="text-sm font-medium">Diagnosis Category</label>

            <div className="mt-2">
              <SearchableSelect
                value={diagnosisCategory}
                onValueChange={(value) =>
                  updateField("diagnosisCategory", setDiagnosisCategory, value)
                }
                options={categoryOptions}
                placeholder="Select category"
                searchPlaceholder="Search diagnosis categories..."
                emptyMessage="No diagnosis categories found."
                disabled={saving}
              />
            </div>

            {errors.diagnosisCategory && (
              <p className="mt-1 text-sm text-destructive">{errors.diagnosisCategory}</p>
            )}
          </div>

          {/* TYPE */}
          <div className={FORM_FIELD_WRAPPER}>
            <label className="text-sm font-medium">Diagnosis Type</label>

            <div className="mt-2">
              <SearchableSelect
                value={diagnosisType}
                onValueChange={(value) =>
                  updateField("diagnosisType", setDiagnosisType, value)
                }
                options={typeOptions}
                placeholder="Select type"
                searchPlaceholder="Search diagnosis types..."
                emptyMessage="No diagnosis types found."
                disabled={saving}
              />
            </div>

            {errors.diagnosisType && (
              <p className="mt-1 text-sm text-destructive">{errors.diagnosisType}</p>
            )}
          </div>

          {/* ICD CODE */}
          <div className={FORM_FIELD_WRAPPER}>
            <label htmlFor="icdCode" className="text-sm font-medium">
              ICD Code
            </label>

            <Input
              id="icdCode"
              value={icdCode}
              onChange={(event) =>
                updateField("icdCode", setIcdCode, event.target.value.toUpperCase())
              }
              placeholder="Enter ICD code"
              disabled={saving}
              className="mt-2"
            />

            {errors.icdCode && (
              <p className="mt-1 text-sm text-destructive">{errors.icdCode}</p>
            )}
          </div>

          {/* ICD VERSION */}
          <div className={FORM_FIELD_WRAPPER}>
            <label htmlFor="icdVersion" className="text-sm font-medium">
              ICD Version
            </label>

            <Input
              id="icdVersion"
              value={icdVersion}
              onChange={(event) =>
                updateField("icdVersion", setIcdVersion, event.target.value)
              }
              placeholder="e.g. ICD-10"
              disabled={saving}
              className="mt-2"
            />

            {errors.icdVersion && (
              <p className="mt-1 text-sm text-destructive">{errors.icdVersion}</p>
            )}
          </div>

          {/* SHORT NAME */}
          <div className={`${FORM_FIELD_WRAPPER} sm:col-span-2`}>
            <label htmlFor="shortName" className="text-sm font-medium">
              Short Name
            </label>

            <Input
              id="shortName"
              value={shortName}
              onChange={(event) =>
                updateField("shortName", setShortName, event.target.value)
              }
              placeholder="Enter short name"
              disabled={saving}
              className="mt-2"
            />

            {errors.shortName && (
              <p className="mt-1 text-sm text-destructive">{errors.shortName}</p>
            )}
          </div>

          {/* DESCRIPTION */}
          <div className={`${FORM_FIELD_WRAPPER} sm:col-span-2`}>
            <label htmlFor="description" className="text-sm font-medium">
              Description
            </label>

            <Textarea
              id="description"
              value={description}
              onChange={(event) =>
                updateField("description", setDescription, event.target.value)
              }
              placeholder="Enter diagnosis description"
              rows={4}
              maxLength={500}
              disabled={saving}
              className={`mt-2 min-h-[110px] ${FORM_TEXTAREA}`}
            />

            <div className="mt-1 flex justify-end">
              <span className="text-xs text-muted-foreground">
                {description.length}/500
              </span>
            </div>

            {errors.description && (
              <p className="mt-1 text-sm text-destructive">{errors.description}</p>
            )}
          </div>
        </div>
      </div>

      {/* FIXED FORM FOOTER */}
      <FormActions
        isEditMode={isEditMode}
        isDirty={isDirty}
        saving={saving}
        onCancel={onCancel}
        submitLabel="Save Diagnosis"
        editLabel="Update Diagnosis"
      />
    </form>
  );
}
