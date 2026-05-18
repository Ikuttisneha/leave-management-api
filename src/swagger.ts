import swaggerJsdoc from "swagger-jsdoc";

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Leave Management API",
      version: "1.0.0",
      description:
        "REST API for employees to request leave and managers to approve or reject requests. Includes leave history with role-based access.",
    },
    servers: [{ url: "/api", description: "API base path" }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        LeaveRequest: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            employeeId: { type: "string" },
            leaveType: { enum: ["ANNUAL", "SICK", "UNPAID", "OTHER"] },
            startDate: { type: "string", example: "2026-06-01" },
            endDate: { type: "string", example: "2026-06-05" },
            reason: { type: "string" },
            status: { enum: ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] },
            managerComment: { type: "string", nullable: true },
            reviewedBy: { type: "string", nullable: true },
            reviewedAt: { type: "string", nullable: true },
            createdAt: { type: "string" },
            updatedAt: { type: "string" },
          },
        },
      },
    },
    paths: {
      "/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Register a new user",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password", "fullName", "department"],
                  properties: {
                    email: { type: "string", example: "new.employee@acme.com" },
                    password: { type: "string", example: "Password123!", minLength: 8 },
                    fullName: { type: "string", example: "Jane Doe" },
                    role: { type: "string", enum: ["EMPLOYEE", "MANAGER"], default: "EMPLOYEE" },
                    department: { type: "string", example: "Engineering" },
                  },
                },
              },
            },
          },
          responses: { "201": { description: "User registered" } },
        },
      },
      "/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Login and receive JWT",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: { type: "string" },
                    password: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Login successful" } },
        },
      },
      "/auth/me": {
        get: {
          tags: ["Auth"],
          summary: "Get current user profile",
          security: [{ bearerAuth: [] }],
          responses: { "200": { description: "Profile returned" } },
        },
      },
      "/leaves": {
        get: {
          tags: ["Leaves"],
          summary: "Leave history (filtered by role)",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "status", in: "query", schema: { type: "string" } },
            { name: "fromDate", in: "query", schema: { type: "string" } },
            { name: "toDate", in: "query", schema: { type: "string" } },
          ],
          responses: { "200": { description: "List of leave requests" } },
        },
        post: {
          tags: ["Leaves"],
          summary: "Apply for leave",
          security: [{ bearerAuth: [] }],
          responses: { "201": { description: "Leave request created" } },
        },
      },
      "/leaves/{id}/review": {
        patch: {
          tags: ["Leaves"],
          summary: "Manager approves or rejects leave",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: { "200": { description: "Leave reviewed" } },
        },
      },
    },
  },
  apis: [],
});
