import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";
import type { JwtPayload, User } from "../domain/types.js";
import { UserRepository } from "../repositories/user.repository.js";
import { ConflictError, UnauthorizedError } from "../utils/errors.js";
import type { LoginInput, RegisterInput } from "../validators/auth.validator.js";

const SALT_ROUNDS = 10;

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterInput): Promise<{ user: User; token: string }> {
    const existing = this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError("Email is already registered");
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const user = this.users.create({
      id: randomUUID(),
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      role: input.role,
      department: input.department,
    });

    return { user, token: this.signToken(user) };
  }

  async login(input: LoginInput): Promise<{ user: User; token: string }> {
    const user = this.users.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const { passwordHash: _, ...safeUser } = user;
    return { user: safeUser, token: this.signToken(safeUser) };
  }

  getProfile(userId: string): User {
    const user = this.users.findById(userId);
    if (!user) {
      throw new UnauthorizedError("User not found");
    }
    return user;
  }

  private signToken(user: User): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions);
  }
}
