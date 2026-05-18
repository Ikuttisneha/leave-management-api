import type Database from "better-sqlite3";
import type { LeaveRequest, LeaveStatus, LeaveType, LeaveWithEmployee } from "../domain/types.js";

interface LeaveRow {
  id: string;
  employee_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveStatus;
  manager_comment: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface LeaveWithEmployeeRow extends LeaveRow {
  employee_name: string;
  employee_email: string;
  employee_department: string;
}

function mapLeave(row: LeaveRow): LeaveRequest {
  return {
    id: row.id,
    employeeId: row.employee_id,
    leaveType: row.leave_type,
    startDate: row.start_date,
    endDate: row.end_date,
    reason: row.reason,
    status: row.status,
    managerComment: row.manager_comment,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLeaveWithEmployee(row: LeaveWithEmployeeRow): LeaveWithEmployee {
  return {
    ...mapLeave(row),
    employeeName: row.employee_name,
    employeeEmail: row.employee_email,
    employeeDepartment: row.employee_department,
  };
}

const SELECT_WITH_EMPLOYEE = `
  SELECT lr.*,
         u.full_name AS employee_name,
         u.email AS employee_email,
         u.department AS employee_department
  FROM leave_requests lr
  JOIN users u ON u.id = lr.employee_id
`;

export interface LeaveFilters {
  employeeId?: string;
  status?: LeaveStatus;
  fromDate?: string;
  toDate?: string;
}

export class LeaveRepository {
  constructor(private readonly db: Database.Database) {}

  create(leave: {
    id: string;
    employeeId: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }): LeaveRequest {
    this.db
      .prepare(
        `INSERT INTO leave_requests (id, employee_id, leave_type, start_date, end_date, reason)
         VALUES (@id, @employeeId, @leaveType, @startDate, @endDate, @reason)`,
      )
      .run(leave);
    return this.findById(leave.id)!;
  }

  findById(id: string): LeaveRequest | null {
    const row = this.db.prepare("SELECT * FROM leave_requests WHERE id = ?").get(id) as
      | LeaveRow
      | undefined;
    return row ? mapLeave(row) : null;
  }

  findByIdWithEmployee(id: string): LeaveWithEmployee | null {
    const row = this.db
      .prepare(`${SELECT_WITH_EMPLOYEE} WHERE lr.id = ?`)
      .get(id) as LeaveWithEmployeeRow | undefined;
    return row ? mapLeaveWithEmployee(row) : null;
  }

  list(filters: LeaveFilters = {}): LeaveWithEmployee[] {
    const conditions: string[] = [];
    const params: Record<string, string> = {};

    if (filters.employeeId) {
      conditions.push("lr.employee_id = @employeeId");
      params.employeeId = filters.employeeId;
    }
    if (filters.status) {
      conditions.push("lr.status = @status");
      params.status = filters.status;
    }
    if (filters.fromDate) {
      conditions.push("lr.end_date >= @fromDate");
      params.fromDate = filters.fromDate;
    }
    if (filters.toDate) {
      conditions.push("lr.start_date <= @toDate");
      params.toDate = filters.toDate;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = this.db
      .prepare(`${SELECT_WITH_EMPLOYEE} ${where} ORDER BY lr.created_at DESC`)
      .all(params) as LeaveWithEmployeeRow[];
    return rows.map(mapLeaveWithEmployee);
  }

  hasOverlappingPendingOrApproved(
    employeeId: string,
    startDate: string,
    endDate: string,
    excludeId?: string,
  ): boolean {
    let sql = `
      SELECT 1 FROM leave_requests
      WHERE employee_id = ?
        AND status IN ('PENDING', 'APPROVED')
        AND start_date <= ?
        AND end_date >= ?
    `;
    const params: string[] = [employeeId, endDate, startDate];
    if (excludeId) {
      sql += " AND id != ?";
      params.push(excludeId);
    }
    const row = this.db.prepare(sql).get(...params);
    return Boolean(row);
  }

  updateStatus(
    id: string,
    status: LeaveStatus,
    reviewedBy: string | null,
    managerComment: string | null,
  ): LeaveRequest | null {
    this.db
      .prepare(
        `UPDATE leave_requests
         SET status = @status,
             reviewed_by = @reviewedBy,
             reviewed_at = datetime('now'),
             manager_comment = @managerComment,
             updated_at = datetime('now')
         WHERE id = @id`,
      )
      .run({ id, status, reviewedBy, managerComment });
    return this.findById(id);
  }

  cancel(id: string, employeeId: string): LeaveRequest | null {
    const result = this.db
      .prepare(
        `UPDATE leave_requests
         SET status = 'CANCELLED', updated_at = datetime('now')
         WHERE id = @id AND employee_id = @employeeId AND status = 'PENDING'`,
      )
      .run({ id, employeeId });
    if (result.changes === 0) return null;
    return this.findById(id);
  }
}
