
import type { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  scrollable?: boolean;
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  scrollable = false,
}: FormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "w-[calc(100%-1rem)] max-w-lg rounded-xl",
          scrollable
            ? "flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0"
            : "max-h-[90dvh] overflow-y-auto",
          className,
        )}
      >
        <DialogHeader
          className={scrollable ? "shrink-0 border-b px-6 py-4" : undefined}
        >
          <DialogTitle>{title}</DialogTitle>

          {description && (
            <DialogDescription>{description}</DialogDescription>
          )}
        </DialogHeader>

        {scrollable ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {children}
          </div>
        ) : (
          children
        )}
      </DialogContent>
    </Dialog>
  );
}
