import type { NewUserEntity, UserEntity } from "./schema";
import type { DbType } from "../../configs/db";

export interface UserRepository {
  findById(id: string, db?: DbType): Promise<UserEntity | undefined>;
  findByEmail(email: string, db?: DbType): Promise<UserEntity | undefined>;
  findByGoogleId(googleId: string, db?: DbType): Promise<UserEntity | undefined>;
  create(data: NewUserEntity, db?: DbType): Promise<UserEntity>;
  update(id: string, data: Partial<NewUserEntity>, db?: DbType): Promise<UserEntity>;
  softDelete(id: string, db?: DbType): Promise<UserEntity | undefined>;
}
