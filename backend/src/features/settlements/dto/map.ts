import type { SettlementEntity } from "../schema";
import type { SettlementResponseDto } from "./response";

export class SettlementMapper {
  static toResponse(
    entity: SettlementEntity & { senderName?: string; receiverName?: string },
  ): SettlementResponseDto.SettlementResponse {
    return {
      amount: entity.amount,
      createdAt: entity.createdAt,
      currency: entity.currency,
      groupId: entity.groupId,
      id: entity.id,
      receiverId: entity.receiverId,
      receiverName: entity.receiverName,
      senderId: entity.senderId,
      senderName: entity.senderName,
      settledAt: entity.settledAt,
    };
  }

  static toResponseList(
    entities: (SettlementEntity & { senderName?: string; receiverName?: string })[],
  ): SettlementResponseDto.SettlementResponse[] {
    return entities.map((entity) => this.toResponse(entity));
  }
}
