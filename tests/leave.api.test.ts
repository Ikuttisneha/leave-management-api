import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { createApp } from "../src/app.js";
import { resetDbForTests, closeDb } from "../src/db/database.js";

describe("Leave Management API", () => {
  let app: Express;
  let employeeToken: string;
  let managerToken: string;
  let leaveId: string;

  beforeAll(async () => {
    resetDbForTests("./data/test-leave.db");
    app = createApp();

    await request(app).post("/api/auth/register").send({
      email: "mgr@test.com",
      password: "Password123!",
      fullName: "Test Manager",
      role: "MANAGER",
      department: "HR",
    });

    const empReg = await request(app).post("/api/auth/register").send({
      email: "emp@test.com",
      password: "Password123!",
      fullName: "Test Employee",
      role: "EMPLOYEE",
      department: "HR",
    });
    employeeToken = empReg.body.data.token;

    const mgrLogin = await request(app).post("/api/auth/login").send({
      email: "mgr@test.com",
      password: "Password123!",
    });
    managerToken = mgrLogin.body.data.token;
  });

  afterAll(() => {
    closeDb();
  });

  it("returns health check", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("employee applies for leave", async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 7);
    const start = tomorrow.toISOString().slice(0, 10);
    const endDate = new Date(tomorrow);
    endDate.setDate(endDate.getDate() + 2);
    const end = endDate.toISOString().slice(0, 10);

    const res = await request(app)
      .post("/api/leaves")
      .set("Authorization", `Bearer ${employeeToken}`)
      .send({
        leaveType: "ANNUAL",
        startDate: start,
        endDate: end,
        reason: "Family event attendance",
      });

    expect(res.status).toBe(201);
    expect(res.body.data.leave.status).toBe("PENDING");
    leaveId = res.body.data.leave.id;
  });

  it("manager approves leave", async () => {
    const res = await request(app)
      .patch(`/api/leaves/${leaveId}/review`)
      .set("Authorization", `Bearer ${managerToken}`)
      .send({ status: "APPROVED", managerComment: "Approved. Enjoy!" });

    expect(res.status).toBe(200);
    expect(res.body.data.leave.status).toBe("APPROVED");
    expect(res.body.data.leave.managerComment).toBe("Approved. Enjoy!");
  });

  it("returns leave history for employee", async () => {
    const res = await request(app)
      .get("/api/leaves?status=APPROVED")
      .set("Authorization", `Bearer ${employeeToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.count).toBeGreaterThanOrEqual(1);
    expect(res.body.data.leaves.every((l: { status: string }) => l.status === "APPROVED")).toBe(true);
  });

  it("rejects unauthenticated access", async () => {
    const res = await request(app).get("/api/leaves");
    expect(res.status).toBe(401);
  });
});
