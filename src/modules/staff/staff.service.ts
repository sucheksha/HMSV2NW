import api from "@/services/api";

import type {
  Staff,
  CreateStaffRequest,
  UpdateStaffRequest,
  StaffListQuery,
  StaffListData,
  StaffListResponse,
  StaffResponse,
  StaffDeleteResponse,
} from "./staff.types";

// ==========================================
// 1. Get Staff - Server-side Pagination
// ==========================================

export const getStaff = async (params: StaffListQuery = {}): Promise<StaffListData> => {
  const response = await api.get<StaffListResponse>("/staff", {
    params,
  });

  return response.data.data;
};

// ==========================================
// 2. Get Staff By ID
// ==========================================

export const getStaffById = async (staffId: string): Promise<Staff> => {
  const response = await api.get<StaffResponse>(`/staff/${staffId}`);

  return response.data.data;
};

// ==========================================
// 3. Create Staff
// ==========================================

export const createStaff = async (data: CreateStaffRequest): Promise<StaffResponse> => {
  const response = await api.post<StaffResponse>("/staff", data);

  return response.data;
};

// ==========================================
// 4. Update Staff
// ==========================================

export const updateStaff = async (
  staffId: string,
  data: UpdateStaffRequest,
): Promise<StaffResponse> => {
  const response = await api.patch<StaffResponse>(`/staff/${staffId}`, data);

  return response.data;
};

// ==========================================
// 5. Delete Staff - Soft Delete
// ==========================================

export const deleteStaff = async (staffId: string): Promise<{ message: string }> => {
  const response = await api.delete<StaffDeleteResponse>(`/staff/${staffId}`);

  return {
    message: response.data.message,
  };
};
