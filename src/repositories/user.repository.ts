import type Database from "better-sqlite3";
import type { Role, User, UserWithPassword } from "../domain/types.js";

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: Role;
  department: string;
  created_at: string;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    department: row.department,
    createdAt: row.created_at,
  };
}

function mapUserWithPassword(row: UserRow): UserWithPassword {
  return { ...mapUser(row), passwordHash: row.password_hash };
}

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): UserWithPassword | null {
    const row = this.db
      .prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE")
      .get(email) as UserRow | undefined;
    return row ? mapUserWithPassword(row) : null;
  }

  findById(id: string): User | null {
    const row = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
    return row ? mapUser(row) : null;
  }

  create(user: {
    id: string;
    email: string;
    passwordHash: string;
    fullName: string;
    role: Role;
    department: string;
  }): User {
    this.db
      .prepare(
        `INSERT INTO users (id, email, password_hash, full_name, role, department)
         VALUES (@id, @email, @passwordHash, @fullName, @role, @department)`,
      )
      .run({
        id: user.id,
        email: user.email.toLowerCase(),
        passwordHash: user.passwordHash,
        fullName: user.fullName,
        role: user.role,
        department: user.department,
      });
    return this.findById(user.id)!;
  }

  listAll(): User[] {
    const rows = this.db.prepare("SELECT * FROM users ORDER BY full_name").all() as UserRow[];
    return rows.map(mapUser);
  }
}
