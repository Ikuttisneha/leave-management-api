import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { getDb, closeDb } from "../db/database.js";
import { UserRepository } from "../repositories/user.repository.js";
import { LeaveRepository } from "../repositories/leave.repository.js";

async function seed() {
  const db = getDb();
  const users = new UserRepository(db);
  const leaves = new LeaveRepository(db);

  const passwordHash = await bcrypt.hash("Password123!", 10);

  const managerId = randomUUID();
  const employee1Id = randomUUID();
  const employee2Id = randomUUID();

  const existing = users.findByEmail("manager@acme.com");
  if (existing) {
    console.log("Seed data already exists. Skipping.");
    closeDb();
    return;
  }

  users.create({
    id: managerId,
    email: "manager@acme.com",
    passwordHash,
    fullName: "Sarah Chen",
    role: "MANAGER",
    department: "Engineering",
  });

  users.create({
    id: employee1Id,
    email: "alice@acme.com",
    passwordHash,
    fullName: "Alice Johnson",
    role: "EMPLOYEE",
    department: "Engineering",
  });

  users.create({
    id: employee2Id,
    email: "bob@acme.com",
    passwordHash,
    fullName: "Bob Williams",
    role: "EMPLOYEE",
    department: "Product",
  });

  const pendingId = randomUUID();
  const approvedId = randomUUID();
  const rejectedId = randomUUID();

  leaves.create({
    id: pendingId,
    employeeId: employee1Id,
    leaveType: "ANNUAL",
    startDate: "2026-07-01",
    endDate: "2026-07-05",
    reason: "Summer vacation with family",
  });

  leaves.create({
    id: approvedId,
    employeeId: employee1Id,
    leaveType: "SICK",
    startDate: "2026-04-10",
    endDate: "2026-04-11",
    reason: "Medical appointment",
  });
  leaves.updateStatus(approvedId, "APPROVED", managerId, "Get well soon.");

  leaves.create({
    id: rejectedId,
    employeeId: employee2Id,
    leaveType: "ANNUAL",
    startDate: "2026-05-20",
    endDate: "2026-05-25",
    reason: "Personal travel during release week",
  });
  leaves.updateStatus(rejectedId, "REJECTED", managerId, "Critical release milestone that week.");

  console.log("Seed complete.\n");
  console.log("Demo accounts (password: Password123!):");
  console.log("  Manager:  manager@acme.com");
  console.log("  Employee: alice@acme.com");
  console.log("  Employee: bob@acme.com");
  console.log("\nSample leave IDs:");
  console.log(`  Pending:  ${pendingId}`);
  console.log(`  Approved: ${approvedId}`);
  console.log(`  Rejected: ${rejectedId}`);

  closeDb();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
