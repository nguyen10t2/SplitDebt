import type { SettlementResponseDto } from "./dto/response";
import type { SettlementRequestDto } from "./dto/request";
import { SettlementMapper } from "./dto/map";
import type { SettlementRepository } from "./repository";
import type { GroupRepository } from "../groups/repository";
import AppError from "../../types/error";
import { logger } from "../../utils/log";

type SettlementResponse = SettlementResponseDto.SettlementResponse;

export class SettlementService {
  constructor(
    private readonly settlementRepo: SettlementRepository,
    private readonly groupRepo: GroupRepository,
  ) {}

  async create(
    data: SettlementRequestDto.CreateSettlementRequest,
  ): Promise<SettlementResponse> {
    // 1. Validation: Kiểm tra thành viên nhóm
    const members = await this.groupRepo.findMembers(data.groupId);
    const memberIds = new Set(members.map((m) => m.userId));

    if (!memberIds.has(data.senderId) || !memberIds.has(data.receiverId)) {
      throw AppError.BadRequest(
        "Người gửi hoặc người nhận không thuộc nhóm này",
      );
    }

    // 2. Persistence
    const settlement = await this.settlementRepo.create({
      amount: data.amount,
      currency: data.currency,
      groupId: data.groupId,
      receiverId: data.receiverId,
      senderId: data.senderId,
      settledAt: data.settledAt ? new Date(data.settledAt) : new Date(),
    });

    logger.info(
      {
        amount: settlement.amount,
        currency: settlement.currency,
        groupId: settlement.groupId,
        receiverId: settlement.receiverId,
        senderId: settlement.senderId,
        settlementId: settlement.id,
      },
      "Settlement created",
    );
    return SettlementMapper.toResponse(settlement);
  }

  async findById(id: string): Promise<SettlementResponse> {
    const settlement = await this.settlementRepo.findById(id);
    if (!settlement) {
      throw AppError.NotFound("Khoản thanh toán không tồn tại");
    }
    return SettlementMapper.toResponse(settlement);
  }

  async findByGroup(groupId: string): Promise<SettlementResponse[]> {
    const settlements = await this.settlementRepo.findByGroup(groupId);
    return SettlementMapper.toResponseList(settlements);
  }

  async cancelSettlement(id: string): Promise<void> {
    const result = await this.settlementRepo.softDelete(id);
    if (!result) {
      throw AppError.NotFound("Khoản thanh toán không tồn tại hoặc đã bị hủy");
    }
    logger.info({ settlementId: id }, "Settlement cancelled");
  }
}
