export type Role = "EMPLOYEE" | "MANAGER";

export type LeaveType = "ANNUAL" | "SICK" | "UNPAID" | "OTHER";

export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  department: string;
  createdAt: string;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  managerComment: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeaveWithEmployee extends LeaveRequest {
  employeeName: string;
  employeeEmail: string;
  employeeDepartment: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}
