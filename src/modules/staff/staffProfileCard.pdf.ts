import { jsPDF } from "jspdf";
import type { Staff } from "./staff.types";

type StaffCardOptions = {
  getDepartmentName?: (staff: Staff) => string;
  getDesignationName?: (staff: Staff) => string;
};

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;

const MARGIN = 8;
const GAP = 4;

const CARD_WIDTH = (PAGE_WIDTH - MARGIN * 2 - GAP * 2) / 3;
const CARD_HEIGHT = (PAGE_HEIGHT - MARGIN * 2 - GAP * 2) / 3;

const formatLabel = (value?: string | null): string => {
  if (!value) return "-";

  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
};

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

const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

const safeFileName = (value: string): string =>
  value
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "staff";

function drawField(doc: jsPDF, label: string, value: string, x: number, y: number, width: number) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(110, 120, 130);
  doc.text(label.toUpperCase(), x, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(35, 45, 55);

  const lines = doc.splitTextToSize(value || "-", width);
  doc.text(lines.slice(0, 2), x, y + 4);
}

function drawStaffCard(doc: jsPDF, staff: Staff, x: number, y: number, options: StaffCardOptions) {
  const fullName =
    staff.displayName ||
    [staff.firstName, staff.middleName, staff.lastName].filter(Boolean).join(" ");

  const innerX = x + 4;
  const innerWidth = CARD_WIDTH - 8;

  // Card border
  doc.setDrawColor(190, 205, 218);
  doc.setFillColor(255, 255, 255);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, CARD_WIDTH, CARD_HEIGHT, 3, 3, "FD");

  // Header
  doc.setFillColor(28, 92, 135);
  doc.roundedRect(x, y, CARD_WIDTH, 11, 3, 3, "F");
  doc.rect(x, y + 8, CARD_WIDTH, 3, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("HOSPITAL STAFF", x + CARD_WIDTH / 2, y + 5, {
    align: "center",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.text("STAFF PROFILE CARD", x + CARD_WIDTH / 2, y + 8.5, {
    align: "center",
  });

  // Initials
  const avatarX = x + CARD_WIDTH / 2;
  const avatarY = y + 17;

  doc.setFillColor(225, 239, 247);
  doc.circle(avatarX, avatarY, 5.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(28, 92, 135);
  doc.text(getInitials(fullName || "Staff"), avatarX, avatarY + 1.5, {
    align: "center",
  });

  // Staff name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(30, 40, 50);

  const nameLines = doc.splitTextToSize(fullName || "Staff", innerWidth);
  doc.text(nameLines.slice(0, 1), avatarX, y + 27, {
    align: "center",
  });

  // Employee ID
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(90, 100, 110);
  doc.text(staff.employeeId || "-", avatarX, y + 31, {
    align: "center",
  });

  doc.setDrawColor(220, 226, 232);
  doc.line(innerX, y + 34, innerX + innerWidth, y + 34);

  // Resolve department and designation
  const department =
    options.getDepartmentName?.(staff) ||
    (typeof staff.departmentId === "object" && staff.departmentId
      ? staff.departmentId.departmentName
      : "-");

  const designation =
    options.getDesignationName?.(staff) ||
    (typeof staff.designationId === "object" && staff.designationId
      ? staff.designationId.roleName
      : "-");

  // Compact single-line field renderer
  const drawCompactField = (label: string, value: string, fieldY: number) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5);
    doc.setTextColor(110, 120, 130);
    doc.text(label.toUpperCase(), innerX, fieldY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(35, 45, 55);

    const lines = doc.splitTextToSize(value || "-", innerWidth);
    doc.text(lines[0], innerX, fieldY + 3.5);
  };

  // Employment information
  drawCompactField("Department", department, y + 39);
  drawCompactField("Designation", designation, y + 47);
  drawCompactField("Employment Type", formatLabel(staff.employmentType), y + 55);
  drawCompactField("Joining Date", formatDate(staff.joiningDate), y + 63);

  // Contact information
  doc.setDrawColor(220, 226, 232);
  doc.line(innerX, y + 70, innerX + innerWidth, y + 70);

  drawCompactField("Mobile", staff.mobileNumber || "-", y + 75);
  drawCompactField("Email", staff.email || "-", y + 83);

  // Status footer
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.setTextColor(
    staff.status === "ACTIVE" ? 30 : 100,
    staff.status === "ACTIVE" ? 110 : 100,
    staff.status === "ACTIVE" ? 65 : 100,
  );

  doc.text(formatLabel(staff.status), x + CARD_WIDTH / 2, y + 90, {
    align: "center",
  });
}

export function downloadStaffProfileCards(
  staffRecords: Staff[],
  options: StaffCardOptions = {},
): void {
  if (staffRecords.length === 0) {
    throw new Error("No staff records selected for profile card download.");
  }

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  staffRecords.forEach((staff, index) => {
    if (index > 0 && index % 9 === 0) {
      doc.addPage("a4", "portrait");
    }

    const position = index % 9;
    const column = position % 3;
    const row = Math.floor(position / 3);

    const x = MARGIN + column * (CARD_WIDTH + GAP);
    const y = MARGIN + row * (CARD_HEIGHT + GAP);

    drawStaffCard(doc, staff, x, y, options);
  });

  const fileName =
    staffRecords.length === 1
      ? `Staff_Profile_${safeFileName(staffRecords[0].employeeId)}.pdf`
      : `Staff_Profile_Cards_${staffRecords.length}_Employees.pdf`;

  doc.save(fileName);
}
