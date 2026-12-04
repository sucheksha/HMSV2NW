//Common Save and Cancel buttons, Add/Edit behaviour, saving indicator

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface FormActionsProps {
  isEditMode: boolean;
  isDirty: boolean;
  saving: boolean;
  loading?: boolean;
  onCancel: () => void;
  submitLabel?: string;
  editLabel?: string;
  cancelLabel?: string;
}

export function FormActions({
  isEditMode,
  isDirty,
  saving,
  loading = false,
  onCancel,
  submitLabel = "Save Details",
  editLabel = "Update Details",
  cancelLabel = "Cancel",
}: FormActionsProps) {
  const isDisabled = saving || loading || (isEditMode && !isDirty);

  return (
    <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-3 border-t bg-background px-6 py-4 sm:flex-row">
      <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
        {cancelLabel}
      </Button>

      <Button type="submit" disabled={isDisabled}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}

        {saving ? "Saving..." : isEditMode ? editLabel : submitLabel}
      </Button>
    </div>
  );
}
