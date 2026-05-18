import { z } from "zod";
import { isValidIsoDate } from "../utils/dates.js";

const isoDate = z
  .string()
  .refine(isValidIsoDate, { message: "Date must be YYYY-MM-DD" });

export const createLeaveSchema = z
  .object({
    leaveType: z.enum(["ANNUAL", "SICK", "UNPAID", "OTHER"]),
    startDate: isoDate,
    endDate: isoDate,
    reason: z.string().min(5, "Reason must be at least 5 characters").max(500),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "endDate must be on or after startDate",
    path: ["endDate"],
  });

export const reviewLeaveSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  managerComment: z.string().max(500).optional(),
});

export const leaveHistoryQuerySchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED"]).optional(),
  fromDate: isoDate.optional(),
  toDate: isoDate.optional(),
  employeeId: z.string().uuid().optional(),
});

export type CreateLeaveInput = z.infer<typeof createLeaveSchema>;
export type ReviewLeaveInput = z.infer<typeof reviewLeaveSchema>;
export type LeaveHistoryQuery = z.infer<typeof leaveHistoryQuerySchema>;
