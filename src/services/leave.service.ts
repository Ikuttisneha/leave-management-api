import { randomUUID } from "node:crypto";
import type { JwtPayload, LeaveWithEmployee } from "../domain/types.js";
import { LeaveRepository } from "../repositories/leave.repository.js";
import { UserRepository } from "../repositories/user.repository.js";
import { daysInclusive, todayIso } from "../utils/dates.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../utils/errors.js";
import type { CreateLeaveInput, LeaveHistoryQuery, ReviewLeaveInput } from "../validators/leave.validator.js";

const MAX_LEAVE_DAYS = 30;

export class LeaveService {
  constructor(
    private readonly leaves: LeaveRepository,
    private readonly users: UserRepository,
  ) {}

  apply(employeeId: string, input: CreateLeaveInput): LeaveWithEmployee {
    const duration = daysInclusive(input.startDate, input.endDate);
    if (duration > MAX_LEAVE_DAYS) {
      throw new ValidationError(`Leave cannot exceed ${MAX_LEAVE_DAYS} days`);
    }
    if (input.startDate < todayIso()) {
      throw new ValidationError("startDate cannot be in the past");
    }

    if (this.leaves.hasOverlappingPendingOrApproved(employeeId, input.startDate, input.endDate)) {
      throw new ConflictError("You already have a pending or approved leave for these dates");
    }

    const leave = this.leaves.create({
      id: randomUUID(),
      employeeId,
      leaveType: input.leaveType,
      startDate: input.startDate,
      endDate: input.endDate,
      reason: input.reason,
    });

    return this.leaves.findByIdWithEmployee(leave.id)!;
  }

  review(managerId: string, leaveId: string, input: ReviewLeaveInput): LeaveWithEmployee {
    const leave = this.leaves.findById(leaveId);
    if (!leave) {
      throw new NotFoundError("Leave request not found");
    }
    if (leave.status !== "PENDING") {
      throw new ConflictError(`Leave is already ${leave.status.toLowerCase()}`);
    }
    if (leave.employeeId === managerId) {
      throw new ForbiddenError("Managers cannot approve their own leave requests");
    }

    const updated = this.leaves.updateStatus(
      leaveId,
      input.status,
      managerId,
      input.managerComment ?? null,
    );
    return this.leaves.findByIdWithEmployee(updated!.id)!;
  }

  cancel(employeeId: string, leaveId: string): LeaveWithEmployee {
    const cancelled = this.leaves.cancel(leaveId, employeeId);
    if (!cancelled) {
      const leave = this.leaves.findById(leaveId);
      if (!leave) throw new NotFoundError("Leave request not found");
      if (leave.employeeId !== employeeId) throw new ForbiddenError("Not your leave request");
      throw new ConflictError("Only pending leave requests can be cancelled");
    }
    return this.leaves.findByIdWithEmployee(leaveId)!;
  }

  getById(actor: JwtPayload, leaveId: string): LeaveWithEmployee {
    const leave = this.leaves.findByIdWithEmployee(leaveId);
    if (!leave) throw new NotFoundError("Leave request not found");

    if (actor.role === "EMPLOYEE" && leave.employeeId !== actor.sub) {
      throw new ForbiddenError("You can only view your own leave requests");
    }
    return leave;
  }

  getHistory(actor: JwtPayload, query: LeaveHistoryQuery): LeaveWithEmployee[] {
    const filters: Parameters<LeaveRepository["list"]>[0] = {
      status: query.status,
      fromDate: query.fromDate,
      toDate: query.toDate,
    };

    if (actor.role === "EMPLOYEE") {
      filters.employeeId = actor.sub;
    } else if (query.employeeId) {
      const employee = this.users.findById(query.employeeId);
      if (!employee) throw new NotFoundError("Employee not found");
      filters.employeeId = query.employeeId;
    }

    return this.leaves.list(filters);
  }
}
