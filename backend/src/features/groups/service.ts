import type { GroupResponseDto } from "./dto/response";
import type { GroupRequestDto } from "./dto/request";
import { GroupMapper } from "./dto/map";
import type { GroupRepository } from "./repository";
import type { ExpenseRepository } from "../expenses/repository";
import type { SettlementRepository } from "../settlements/repository";
import {
  DebtEngine,
  type SettlementSuggestion,
  type UserBalance,
} from "../../core/debt-engine";
import AppError from "../../types/error";
import { db } from "../../configs/db";
import { logger } from "../../utils/log";

type GroupResponse = GroupResponseDto.GroupResponse;
type GroupMemberResponse = GroupResponseDto.GroupMemberResponse;

export interface GroupSummary extends GroupResponse {
  balances: (UserBalance & { fullName: string })[];
  suggestions: (SettlementSuggestion & {
    fromUserName: string;
    toUserName: string;
  })[];
}

export class GroupService {
  constructor(
    private readonly groupRepo: GroupRepository,
    private readonly expenseRepo: ExpenseRepository,
    private readonly settlementRepo: SettlementRepository,
  ) {}

  async create(
    data: GroupRequestDto.CreateGroupRequest,
    creatorId: string,
  ): Promise<GroupResponse> {
    // Generate a simple 8-10 char invite code
    const inviteCode = Math.random()
      .toString(36)
      .substring(2, 10)
      .toUpperCase();

    return await db.transaction(async (tx) => {
      const group = await this.groupRepo.create(
        {
          defaultCurrency: data.defaultCurrency ?? "VND",
          description: data.description ?? null,
          inviteCode,
          name: data.name,
        },
        tx,
      );

      // TỰ ĐỘNG THÊM NGƯỜI TẠO VÀO NHÓM VỚI QUYỀN ADMIN
      await this.groupRepo.addMember(
        {
          groupId: group.id,
          role: "ADMIN",
          userId: creatorId,
        },
        tx,
      );

      logger.info(
        { groupId: group.id, name: group.name, creatorId },
        "Group created",
      );
      return GroupMapper.toResponse(group);
    });
  }

  async joinByInviteCode(code: string, userId: string): Promise<GroupResponse> {
    const group = await this.groupRepo.findByInviteCode(code);
    if (!group) {
      logger.warn({ code, userId }, "Invalid invite code attempt");
      throw AppError.NotFound("Mã mời không hợp lệ hoặc nhóm đã bị xóa");
    }

    try {
      await this.groupRepo.addMember({
        groupId: group.id,
        role: "MEMBER",
        userId,
      });
      logger.info(
        { groupId: group.id, userId, code },
        "User joined group via invite code",
      );
    } catch (error: any) {
      if (error.status !== 409) {
        // Nếu không phải lỗi đã tham gia thì ném tiếp
        throw error;
      }
    }

    return GroupMapper.toResponse(group);
  }

  async findAllByUser(userId: string): Promise<GroupResponse[]> {
    const groups = await this.groupRepo.findAllByUser(userId);
    return groups.map((g) => {
      const res = GroupMapper.toResponse(g);
      res.userBalance = g.userBalance ?? 0;
      return res;
    });
  }

  async findById(id: string): Promise<GroupResponse> {
    const group = await this.groupRepo.findById(id);
    if (!group) {
      throw AppError.NotFound("Không tìm thấy nhóm");
    }
    return GroupMapper.toResponse(group);
  }

  /**
   * Lấy tổng kết nợ nần và gợi ý thanh toán cho toàn bộ nhóm
   */
  async getGroupSummary(groupId: string): Promise<GroupSummary> {
    const [group, members, expensesWithSharesRaw, settlements] =
      await Promise.all([
        this.findById(groupId),
        this.groupRepo.findMembers(groupId),
        this.expenseRepo.findByGroupWithShares(groupId),
        this.settlementRepo.findByGroup(groupId),
      ]);

    const userIds = members.map((m) => m.userId);
    const userNameMap = new Map(members.map((m) => [m.userId, m.fullName]));

    // 1. Map raw data for debt engine
    const expensesWithShares = expensesWithSharesRaw.map((e) => ({
      amount: Number(e.amount),
      payerId: e.payerId,
      shares: e.shares.map((s) => ({
        amount: Number(s.shareAmount),
        userId: s.userId,
      })),
    }));

    // 2. Compute net balances
    const balances = DebtEngine.calculateNetBalances(
      userIds,
      expensesWithShares,
      settlements.map((s) => ({
        amount: Number(s.amount),
        receiverId: s.receiverId,
        senderId: s.senderId,
      })),
    );

    // 3. Simplify debts for suggestions
    const suggestions = DebtEngine.simplifyDebts(balances);

    return {
      ...group,
      balances: balances.map((b) => ({
        ...b,
        fullName: userNameMap.get(b.userId) || "Unknown",
      })),
      suggestions: suggestions.map((s) => ({
        ...s,
        fromUserName: userNameMap.get(s.fromUserId) || "Unknown",
        toUserName: userNameMap.get(s.toUserId) || "Unknown",
      })),
    };
  }

  async addMember(
    groupId: string,
    data: GroupRequestDto.AddMemberRequest,
  ): Promise<GroupMemberResponse> {
    await this.findById(groupId); // Kiểm tra nhóm tồn tại

    const member = await this.groupRepo.addMember({
      groupId,
      role: data.role ?? "MEMBER",
      userId: data.userId,
    });

    return GroupMapper.toMemberResponse({ ...member, fullName: "New Member" }); // Note: Simplified, real fix would fetch user name
  }

  async getMembers(groupId: string): Promise<GroupMemberResponse[]> {
    const members = await this.groupRepo.findMembers(groupId);
    return members.map((m) => GroupMapper.toMemberResponse(m));
  }

  async deleteGroup(id: string): Promise<void> {
    const result = await this.groupRepo.softDelete(id);
    if (!result) {
      throw AppError.NotFound("Nhóm không tồn tại hoặc đã bị xóa");
    }
  }
}
