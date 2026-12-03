// 1. Staff Enums and Types
export type StaffAccountType = "SYSTEM_USER" | "EMPLOYEE_ONLY";
export type StaffStatus = "ACTIVE" | "INACTIVE" | "DISABLED";
export type StaffUpdateStatus = "ACTIVE" | "INACTIVE";
export type EmploymentStatus =
  "ACTIVE" | "ON_LEAVE" | "SUSPENDED" | "RESIGNED" | "TERMINATED" | "RETIRED";
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "VISITING" | "TRAINEE";
export type StaffGender = "MALE" | "FEMALE" | "OTHER";
export type StaffBloodGroup =
  | "A_POSITIVE"
  | "A_NEGATIVE"
  | "B_POSITIVE"
  | "B_NEGATIVE"
  | "AB_POSITIVE"
  | "AB_NEGATIVE"
  | "O_POSITIVE"
  | "O_NEGATIVE";
export type StaffSystemRole =
  | "DOCTOR"
  | "NURSE"
  | "RECEPTIONIST"
  | "LAB_TECHNICIAN"
  | "PHARMACIST"
  | "ACCOUNTANT"
  | "RADIOLOGIST"
  | "ADMIN_STAFF"
  | "SECURITY";
// 2. Staff Address , Populated location reference
export interface StaffLocationRef {
  _id: string;
  name: string;
  code?: string;
}
export type StaffLocationValue = StaffLocationRef | string | null;
// Staff Address
export interface StaffAddress {
  line1?: string;
  line2?: string;
  stateId?: StaffLocationValue;
  districtId?: StaffLocationValue;
  talukaId?: StaffLocationValue;
  pincode?: string;
}
// 3. Populated Master References
export interface StaffDepartmentRef {
  _id: string;
  departmentName: string;
  departmentCode?: string;
}
export interface StaffDesignationRef {
  _id: string;
  roleName: string;
  roleId?: string;
}
export type StaffDepartment = StaffDepartmentRef | string | null;
export type StaffDesignation = StaffDesignationRef | string | null;
// 4. Staff Interface
export interface Staff {
  _id: string;
  hospitalId: string;
  employeeId: string;
  // Account Information
  accountType: StaffAccountType;

  // Basic Information
  firstName: string;
  middleName?: string;
  lastName: string;
  displayName: string;

  // Department and Designation
  departmentId: StaffDepartment;
  designationId: StaffDesignation;

  // Employment Information
  joiningDate?: string | null;
  employmentType?: EmploymentType | null;
  employmentStatus: EmploymentStatus;
  reportingTo?: string | null;

  // Personal Information
  gender?: StaffGender | null;
  dateOfBirth?: string | null;
  bloodGroup?: StaffBloodGroup | null;

  // Document References
  profileImage?: string | null;
  profileImageDocumentId?: string | null;
  signatureDocumentId?: string | null;

  // Address
  address?: StaffAddress;

  // Contact Information
  email?: string | null;
  mobileNumber?: string | null;

  // System Authorization
  role?: StaffSystemRole;

  // Account Status
  status: StaffStatus;

  // Account Security
  lastLogin?: string | null;
  mustChangePassword?: boolean;

  // Audit Information
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  disabledBy?: string | null;

  deletedAt?: string | null;
  disabledAt?: string | null;

  isDeleted: boolean;

  createdAt: string;
  updatedAt: string;
}

// 5. Create Staff Request
export interface CreateStaffBase {
  firstName: string;
  middleName?: string | null;
  lastName: string;
  displayName: string;

  departmentId?: string | null;
  designationId?: string | null;

  joiningDate?: string | null;
  employmentType?: EmploymentType | null;
  employmentStatus?: EmploymentStatus;

  reportingTo?: string | null;

  gender?: StaffGender | null;
  dateOfBirth?: string | null;
  bloodGroup?: StaffBloodGroup | null;

  address?: StaffAddress;

  email?: string | null;
  mobileNumber?: string | null;
}

export type CreateStaffRequest =
  | (CreateStaffBase & {
      accountType: "SYSTEM_USER";
      password: string;
      role: StaffSystemRole;
    })
  | (CreateStaffBase & {
      accountType: "EMPLOYEE_ONLY";
      password?: never;
      role?: never;
    });

// 6. Update Staff Request

export interface UpdateStaffRequest {
  firstName?: string;
  middleName?: string | null;
  lastName?: string;
  displayName?: string;

  departmentId?: string | null;
  designationId?: string | null;

  joiningDate?: string | null;
  employmentType?: EmploymentType | null;
  employmentStatus?: EmploymentStatus;

  reportingTo?: string | null;

  gender?: StaffGender | null;
  dateOfBirth?: string | null;
  bloodGroup?: StaffBloodGroup | null;

  address?: StaffAddress;

  email?: string | null;
  mobileNumber?: string | null;

  role?: StaffSystemRole;

  status?: StaffUpdateStatus;
}
// 7. Staff List Query Parameters

export interface StaffListQuery {
  // Pagination
  page?: number;
  limit?: number;

  // Search
  search?: string;

  // Filters
  accountType?: StaffAccountType;
  departmentId?: string;
  designationId?: string;

  bloodGroup?: StaffBloodGroup;
  employmentType?: EmploymentType;
  employmentStatus?: EmploymentStatus;

  status?: StaffStatus;
  gender?: StaffGender;

  // Sorting
  sortBy?: "createdAt" | "updatedAt" | "employeeId" | "firstName" | "displayName" | "joiningDate";

  sortOrder?: "asc" | "desc";
}
// 8. Staff Pagination

export interface StaffPagination {
  totalRecords: number;
  currentPage: number;
  totalPages: number;
  limit: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
// 9. Staff List Data

export interface StaffListData {
  staff: Staff[];
  pagination: StaffPagination;
}

// 10. API Response Types

export interface StaffListResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: StaffListData;
  errors: string[];
}

export interface StaffResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: Staff;
  errors: string[];
}

export interface StaffDeleteResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: null;
  errors: string[];
}
