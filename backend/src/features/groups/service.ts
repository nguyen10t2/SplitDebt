import type { GroupResponseDto } from "./dto/response";
import type { GroupRequestDto } from "./dto/request";
import { GroupMapper } from "./dto/map";
import type { GroupRepository } from "./repository";
import type { ExpenseRepository } from "../expenses/repository";
import type { SettlementRepository } from "../settlements/repository";
import type { UserRepository } from "../users/repository";
import { DebtEngine, type SettlementSuggestion, type UserBalance } from "../../core/debt-engine";
import AppError from "../../types/error";
import { db } from "../../configs/db";
import { logger } from "../../utils/log";
import { generateInviteCode } from "../../utils/random";
import { Currency, GroupRole, CACHE_EXPIRATION } from "../enum";
import type { CacheStore } from "../../utils/cache";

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
  // eslint-disable-next-line max-params
  constructor(
    private readonly groupRepo: GroupRepository,
    private readonly expenseRepo: ExpenseRepository,
    private readonly settlementRepo: SettlementRepository,
    private readonly userRepo: UserRepository,
    private readonly cache: CacheStore,
  ) {}

  async create(
    data: GroupRequestDto.CreateGroupRequest,
    creatorId: string,
  ): Promise<GroupResponse> {
    // Generate a simple 8-10 char invite code
    const inviteCode = generateInviteCode();

    return await db.transaction(async (tx) => {
      const group = await this.groupRepo.create(
        {
          defaultCurrency: data.defaultCurrency ?? Currency.VND,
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
          role: GroupRole.ADMIN,
          userId: creatorId,
        },
        tx,
      );

      logger.info({ groupId: group.id, name: group.name, creatorId }, "Group created");
      return GroupMapper.toResponse(group);
    });
  }

  async joinByInviteCode(code: string, userId: string): Promise<GroupResponse> {
    const group = await this.groupRepo.findByInviteCode(code);
    if (!group) {
      logger.warn({ code, userId }, "Invalid invite code attempt");
      throw AppError.NotFound("INVALID_INVITE_CODE");
    }

    try {
      await this.groupRepo.addMember({
        groupId: group.id,
        role: GroupRole.MEMBER,
        userId,
      });
      logger.info({ groupId: group.id, userId, code }, "User joined group via invite code");
      // Invalidate group summary cache since a new member joined
      await this.cache.delete(`group_summary:${group.id}`);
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

  async findById(id: string, currentUserId?: string): Promise<GroupResponse> {
    if (currentUserId) {
      await this.ensureMembership(id, currentUserId);
    }

    const group = await this.groupRepo.findById(id);
    if (!group) {
      throw AppError.NotFound("GROUP_NOT_FOUND");
    }
    return GroupMapper.toResponse(group);
  }

  /**
   * Lấy tổng kết nợ nần và gợi ý thanh toán cho toàn bộ nhóm
   */
  async getGroupSummary(groupId: string, currentUserId: string): Promise<GroupSummary> {
    await this.ensureMembership(groupId, currentUserId);

    const cacheKey = `group_summary:${groupId}`;
    const cachedSummary = await this.cache.get<GroupSummary>(cacheKey);
    if (cachedSummary) {
      return cachedSummary;
    }

    const [group, members, expensesWithSharesRaw, settlements] = await Promise.all([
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

    const summary: GroupSummary = {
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

    // Cache the result for 5 minutes
    await this.cache.set(cacheKey, summary, CACHE_EXPIRATION);
    return summary;
  }

  async addMember(
    groupId: string,
    data: GroupRequestDto.AddMemberRequest,
    currentUserId: string,
  ): Promise<GroupMemberResponse> {
    await this.findById(groupId); // Kiểm tra nhóm tồn tại
    await this.ensureAdmin(groupId, currentUserId);

    const member = await this.groupRepo.addMember({
      groupId,
      role: data.role ?? GroupRole.MEMBER,
      userId: data.userId,
    });

    const user = await this.userRepo.findById(data.userId);

    // Invalidate group summary cache
    await this.cache.delete(`group_summary:${groupId}`);

    return GroupMapper.toMemberResponse({
      ...member,
      fullName: user?.fullName || "Unknown Member",
    });
  }

  async getMembers(groupId: string, currentUserId: string): Promise<GroupMemberResponse[]> {
    await this.ensureMembership(groupId, currentUserId);
    const members = await this.groupRepo.findMembers(groupId);
    return members.map((m) => GroupMapper.toMemberResponse(m));
  }

  async deleteGroup(id: string, currentUserId: string): Promise<void> {
    await this.ensureAdmin(id, currentUserId);
    const result = await this.groupRepo.softDelete(id);
    if (!result) {
      throw AppError.NotFound("GROUP_NOT_FOUND");
    }
    // Invalidate group summary cache
    await this.cache.delete(`group_summary:${id}`);
  }

  private async ensureMembership(groupId: string, userId: string): Promise<void> {
    const members = await this.groupRepo.findMembers(groupId);
    const isMember = members.some((m) => m.userId === userId);
    if (!isMember) {
      throw AppError.Forbidden("You are not a member of this group");
    }
  }

  private async ensureAdmin(groupId: string, userId: string): Promise<void> {
    const members = await this.groupRepo.findMembers(groupId);
    const member = members.find((m) => m.userId === userId);
    if (!member || member.role !== GroupRole.ADMIN) {
      throw AppError.Forbidden("Only group admins can perform this action");
    }
  }
}
