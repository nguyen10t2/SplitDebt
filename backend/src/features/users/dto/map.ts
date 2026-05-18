import type { UserEntity } from "../schema";
import type { UserResponseDto } from "./response";

export class UserMapper {
  static toResponse(entity: UserEntity): UserResponseDto.UserResponse {
    return {
      createdAt: entity.createdAt,
      email: entity.email,
      fullName: entity.fullName,
      id: entity.id,
      isActive: entity.isActive,
      phone: entity.phone ?? undefined,
      preferredCurrency: entity.preferredCurrency,
      updatedAt: entity.updatedAt,
    };
  }

  static toResponseList(entities: UserEntity[]): UserResponseDto.UserResponse[] {
    return entities.map((entity) => this.toResponse(entity));
  }
}
