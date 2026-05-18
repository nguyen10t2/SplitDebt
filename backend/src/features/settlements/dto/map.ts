import type { SettlementEntity } from "../schema";
import type { SettlementResponseDto } from "./response";

export class SettlementMapper {
  static toResponse(entity: SettlementEntity): SettlementResponseDto.SettlementResponse {
    return {
      amount: entity.amount,
      createdAt: entity.createdAt,
      currency: entity.currency,
      groupId: entity.groupId,
      id: entity.id,
      receiverId: entity.receiverId,
      senderId: entity.senderId,
      settledAt: entity.settledAt,
    };
  }

  static toResponseList(entities: SettlementEntity[]): SettlementResponseDto.SettlementResponse[] {
    return entities.map((entity) => this.toResponse(entity));
  }
}
