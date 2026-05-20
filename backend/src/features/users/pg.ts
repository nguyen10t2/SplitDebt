import { and, eq, isNull } from "drizzle-orm";
import { db, type DbType } from "../../configs/db";
import type { UserRepository } from "./repository";
import { users, type UserEntity, type NewUserEntity } from "./schema";
import AppError from "../../types/error";

export class DrizzleUsers implements UserRepository {
  private baseQuery(pool: DbType = db) {
    return pool;
  }

  async findById(id: string, pool?: DbType): Promise<UserEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .select()
      .from(users)
      .where(and(eq(users.id, id), isNull(users.deletedAt)));
    return result;
  }

  async findByEmail(email: string, pool?: DbType): Promise<UserEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .select()
      .from(users)
      .where(and(eq(users.email, email.toLowerCase()), isNull(users.deletedAt)));
    return result;
  }

  async findByGoogleId(googleId: string, pool?: DbType): Promise<UserEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .select()
      .from(users)
      .where(and(eq(users.googleId, googleId), isNull(users.deletedAt)));
    return result;
  }

  async create(data: NewUserEntity, pool?: DbType): Promise<UserEntity> {
    const query = this.baseQuery(pool);
    try {
      const [result] = await query.insert(users).values(data).returning();
      return result;
    } catch (error: any) {
      if (error.code === "23505") {
        throw AppError.Conflict("Email already exists");
      }
      throw error;
    }
  }

  async update(id: string, data: Partial<NewUserEntity>, pool?: DbType): Promise<UserEntity> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .update(users)
      .set(data)
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
      .returning();

    if (!result) {
      throw AppError.NotFound(`User with id ${id} not found`);
    }

    return result;
  }

  async softDelete(id: string, pool?: DbType): Promise<UserEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .update(users)
      .set({ deletedAt: new Date() })
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
      .returning();
    return result;
  }
}
