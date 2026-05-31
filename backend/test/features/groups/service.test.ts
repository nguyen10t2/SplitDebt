import { beforeEach, describe, expect, mock, test } from "bun:test";
import { GroupService } from "../../../src/features/groups/service";

describe("GroupService - High Coverage", () => {
  let groupService: GroupService;
  let mockGroupRepo: any;
  let mockExpenseRepo: any;
  let mockSettlementRepo: any;
  let mockUserRepo: any;
  let mockCache: any;

  beforeEach(() => {
    mockGroupRepo = {
      addMember: mock(),
      create: mock(),
      findById: mock(),
      findMembers: mock(),
      findByInviteCode: mock(),
      softDelete: mock(),
    };
    mockExpenseRepo = {
      findByGroup: mock(),
      findByGroupWithShares: mock(),
      findSharesByExpense: mock(),
    };
    mockSettlementRepo = {
      findByGroup: mock(),
    };
    mockUserRepo = {
      findById: mock(),
    };
    mockCache = {
      get: mock(),
      set: mock(),
      delete: mock(),
    };
    groupService = new GroupService(
      mockGroupRepo,
      mockExpenseRepo,
      mockSettlementRepo,
      mockUserRepo,
      mockCache,
    );
  });

  describe("createGroup", () => {
    test("should successfully create group and add creator as ADMIN", async () => {
      mockGroupRepo.create.mockResolvedValue({
        createdAt: new Date(),
        id: "g1",
        name: "New",
        inviteCode: "ABC",
        updatedAt: new Date(),
      });
      mockGroupRepo.addMember.mockResolvedValue({
        userId: "u1",
        groupId: "g1",
        role: "ADMIN",
      });

      const res = await groupService.create({ name: "New" }, "u1");
      expect(res.name).toBe("New");
      expect(mockGroupRepo.addMember).toHaveBeenCalled();
    });
  });

  describe("joinByInviteCode", () => {
    test("should join group with valid code", async () => {
      mockGroupRepo.findByInviteCode.mockResolvedValue({
        id: "g1",
        inviteCode: "CODE",
      });
      mockGroupRepo.addMember.mockResolvedValue({
        userId: "u2",
        groupId: "g1",
      });

      const res = await groupService.joinByInviteCode("CODE", "u2");
      expect(res.id).toBe("g1");
      expect(mockCache.delete).toHaveBeenCalled();
    });

    test("should throw if code invalid", async () => {
      mockGroupRepo.findByInviteCode.mockResolvedValue(null);
      expect(groupService.joinByInviteCode("BAD", "u1")).rejects.toThrow("INVALID_INVITE_CODE");
    });
  });

  describe("getGroupSummary", () => {
    test("should compute correct balances for circular debts", async () => {
      const now = new Date();
      mockGroupRepo.findById.mockResolvedValue({
        createdAt: now,
        id: "g1",
        name: "G1",
        updatedAt: now,
      });
      mockGroupRepo.findMembers.mockResolvedValue([
        { userId: "A", fullName: "User A" },
        { userId: "B", fullName: "User B" },
        { userId: "C", fullName: "User C" },
      ]);
      mockCache.get.mockResolvedValue(null);

      // A pays 300, split between A, B, C (100 each)
      // Net: A: +200, B: -100, C: -100
      mockExpenseRepo.findByGroupWithShares.mockResolvedValue([
        {
          amount: 300,
          id: "e1",
          payerId: "A",
          shares: [
            { shareAmount: 100, userId: "A" },
            { shareAmount: 100, userId: "B" },
            { shareAmount: 100, userId: "C" },
          ],
        },
      ]);
      mockSettlementRepo.findByGroup.mockResolvedValue([]);

      const res = await groupService.getGroupSummary("g1", "A");
      expect(res.balances.find((b) => b.userId === "A")?.netAmount).toBe(200);
      expect(res.suggestions).toHaveLength(2);
      expect(res.balances[0].fullName).toBeDefined();
    });

    test("should throw if group not found", async () => {
      mockGroupRepo.findMembers.mockResolvedValue([{ userId: "A" }]);
      mockGroupRepo.findById.mockResolvedValue(null);
      expect(groupService.getGroupSummary("none", "A")).rejects.toThrow("GROUP_NOT_FOUND");
    });
  });

  describe("addMember", () => {
    test("should add member if group exists", async () => {
      mockGroupRepo.findById.mockResolvedValue({ id: "g1" });
      mockGroupRepo.findMembers.mockResolvedValue([{ userId: "adminId", role: "ADMIN" }]);
      mockGroupRepo.addMember.mockResolvedValue({
        userId: "u1",
        groupId: "g1",
        role: "MEMBER",
      });

      const res = await groupService.addMember("g1", { userId: "u1" }, "adminId");
      expect(res.userId).toBe("u1");
      expect(mockCache.delete).toHaveBeenCalled();
    });
  });

  describe("getMembers", () => {
    test("should return list of members with names", async () => {
      mockGroupRepo.findMembers.mockResolvedValue([
        { userId: "u1", fullName: "User 1", role: "ADMIN" },
        { userId: "u2", fullName: "User 2", role: "MEMBER" },
      ]);

      const res = await groupService.getMembers("g1", "u1");
      expect(res).toHaveLength(2);
      expect(res[0].fullName).toBe("User 1");
    });
  });

  describe("deleteGroup", () => {
    test("should throw if not found or already deleted", async () => {
      mockGroupRepo.findMembers.mockResolvedValue([{ userId: "adminId", role: "ADMIN" }]);
      mockGroupRepo.softDelete.mockResolvedValue(null);
      expect(groupService.deleteGroup("none", "adminId")).rejects.toThrow("GROUP_NOT_FOUND");
    });
  });
});
