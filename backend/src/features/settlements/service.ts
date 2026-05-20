import type { SettlementResponseDto } from "./dto/response";
import type { SettlementRequestDto } from "./dto/request";
import { SettlementMapper } from "./dto/map";
import type { SettlementRepository } from "./repository";
import type { GroupRepository } from "../groups/repository";
import AppError from "../../types/error";
import { logger } from "../../utils/log";
import type { SharedDto } from "../../types/shared";
import type { CacheStore } from "../../utils/cache";

type SettlementResponse = SettlementResponseDto.SettlementResponse;

export class SettlementService {
  constructor(
    private readonly settlementRepo: SettlementRepository,
    private readonly groupRepo: GroupRepository,
    private readonly cache: CacheStore,
  ) {}

  async create(
    data: SettlementRequestDto.CreateSettlementRequest,
    currentUserId: string,
  ): Promise<SettlementResponse> {
    // 1. Validation: Kiểm tra thành viên nhóm
    const members = await this.groupRepo.findMembers(data.groupId);
    const memberIds = new Set(members.map((m) => m.userId));

    // Requester must be a member of the group
    if (!memberIds.has(currentUserId)) {
      throw AppError.Forbidden("You are not a member of this group");
    }

    if (!memberIds.has(data.senderId) || !memberIds.has(data.receiverId)) {
      throw AppError.BadRequest("SENDER_RECEIVER_NOT_IN_GROUP");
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

    // Invalidate group summary cache
    await this.cache.delete(`group_summary:${data.groupId}`);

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

  async findById(id: string, currentUserId: string): Promise<SettlementResponse> {
    const settlement = await this.settlementRepo.findById(id);
    if (!settlement) {
      throw AppError.NotFound("SETTLEMENT_NOT_FOUND");
    }

    await this.ensureMembership(settlement.groupId, currentUserId);
    return SettlementMapper.toResponse(settlement);
  }

  async findByGroup(
    groupId: string,
    currentUserId: string,
    pagination: SharedDto.PaginationRequest = { limit: 20, page: 1 },
  ): Promise<SharedDto.Paginated<SettlementResponseDto.SettlementResponse>> {
    await this.ensureMembership(groupId, currentUserId);

    const limit = pagination.limit ?? 20;
    const page = pagination.page ?? 1;
    const offset = (page - 1) * limit;

    const { items, total } = await this.settlementRepo.findPaginatedByGroup(groupId, {
      limit,
      offset,
    });

    return {
      items: SettlementMapper.toResponseList(items),
      meta: {
        limit,
        page,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async cancelSettlement(id: string, currentUserId: string): Promise<void> {
    const settlement = await this.settlementRepo.findById(id);
    if (!settlement) {
      throw AppError.NotFound("SETTLEMENT_NOT_FOUND");
    }

    const members = await this.groupRepo.findMembers(settlement.groupId);
    const member = members.find((m) => m.userId === currentUserId);

    if (!member) {
      throw AppError.Forbidden("You are not a member of this group");
    }

    // Only sender, receiver or admin can cancel the settlement
    if (
      settlement.senderId !== currentUserId &&
      settlement.receiverId !== currentUserId &&
      member.role !== "ADMIN"
    ) {
      throw AppError.Forbidden("You do not have permission to cancel this settlement");
    }

    await this.settlementRepo.softDelete(id);
    
    // Invalidate group summary cache
    await this.cache.delete(`group_summary:${settlement.groupId}`);
    
    logger.info({ settlementId: id, deletedBy: currentUserId }, "Settlement cancelled");
  }

  private async ensureMembership(groupId: string, userId: string): Promise<void> {
    const members = await this.groupRepo.findMembers(groupId);
    const isMember = members.some((m) => m.userId === userId);
    if (!isMember) {
      throw AppError.Forbidden("You are not a member of this group");
    }
  }
}
