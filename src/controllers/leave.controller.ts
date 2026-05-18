import type { Request, Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import { LeaveService } from "../services/leave.service.js";
import type { CreateLeaveInput, LeaveHistoryQuery, ReviewLeaveInput } from "../validators/leave.validator.js";

export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  apply = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { user } = req as AuthenticatedRequest;
      const leave = this.leaveService.apply(user.sub, req.body as CreateLeaveInput);
      res.status(201).json({ success: true, data: { leave } });
    } catch (err) {
      next(err);
    }
  };

  review = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { user } = req as AuthenticatedRequest;
      const leave = this.leaveService.review(
        user.sub,
        req.params.id as string,
        req.body as ReviewLeaveInput,
      );
      res.json({ success: true, data: { leave } });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { user } = req as AuthenticatedRequest;
      const leave = this.leaveService.cancel(user.sub, req.params.id as string);
      res.json({ success: true, data: { leave } });
    } catch (err) {
      next(err);
    }
  };

  getOne = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const leave = this.leaveService.getById((req as AuthenticatedRequest).user, req.params.id as string);
      res.json({ success: true, data: { leave } });
    } catch (err) {
      next(err);
    }
  };

  history = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const leaves = this.leaveService.getHistory((req as AuthenticatedRequest).user, req.query as LeaveHistoryQuery);
      res.json({
        success: true,
        data: {
          leaves,
          count: leaves.length,
        },
      });
    } catch (err) {
      next(err);
    }
  };
}
