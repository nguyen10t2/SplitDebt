import type { GroupEntity, GroupMemberEntity } from "../schema";
import type { GroupResponseDto } from "./response";

export class GroupMapper {
  static toResponse(entity: GroupEntity): GroupResponseDto.GroupResponse {
    return {
      createdAt: entity.createdAt,
      defaultCurrency: entity.defaultCurrency,
      description: entity.description,
      id: entity.id,
      inviteCode: entity.inviteCode,
      name: entity.name,
      updatedAt: entity.updatedAt,
    };
  }

  static toMemberResponse(
    entity: GroupMemberEntity & { fullName: string },
  ): GroupResponseDto.GroupMemberResponse {
    return {
      fullName: entity.fullName,
      groupId: entity.groupId,
      joinedAt: entity.joinedAt,
      role: entity.role,
      userId: entity.userId,
    };
  }
}
