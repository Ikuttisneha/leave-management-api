import { Router } from "express";
import { getDb } from "../db/database.js";
import { AuthController } from "../controllers/auth.controller.js";
import { LeaveController } from "../controllers/leave.controller.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { UserRepository } from "../repositories/user.repository.js";
import { LeaveRepository } from "../repositories/leave.repository.js";
import { AuthService } from "../services/auth.service.js";
import { LeaveService } from "../services/leave.service.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";
import {
  createLeaveSchema,
  leaveHistoryQuerySchema,
  reviewLeaveSchema,
} from "../validators/leave.validator.js";

export function createApiRouter(): Router {
  const db = getDb();
  const userRepo = new UserRepository(db);
  const leaveRepo = new LeaveRepository(db);

  const authService = new AuthService(userRepo);
  const leaveService = new LeaveService(leaveRepo, userRepo);

  const authController = new AuthController(authService);
  const leaveController = new LeaveController(leaveService);

  const router = Router();

  router.post("/auth/register", validate(registerSchema), authController.register);
  router.post("/auth/login", validate(loginSchema), authController.login);
  router.get("/auth/me", authenticate, authController.me);

  router.post(
    "/leaves",
    authenticate,
    requireRole("EMPLOYEE", "MANAGER"),
    validate(createLeaveSchema),
    leaveController.apply,
  );

  router.get(
    "/leaves",
    authenticate,
    validate(leaveHistoryQuerySchema, "query"),
    leaveController.history,
  );

  router.get("/leaves/:id", authenticate, leaveController.getOne);

  router.patch(
    "/leaves/:id/review",
    authenticate,
    requireRole("MANAGER"),
    validate(reviewLeaveSchema),
    leaveController.review,
  );

  router.patch(
    "/leaves/:id/cancel",
    authenticate,
    requireRole("EMPLOYEE", "MANAGER"),
    leaveController.cancel,
  );

  return router;
}
