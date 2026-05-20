import { beforeEach, describe, expect, mock, test } from "bun:test";
import { SettlementService } from "../../../src/features/settlements/service";

describe("SettlementService - High Coverage", () => {
  let settlementService: SettlementService;
  let mockSettlementRepo: any;
  let mockGroupRepo: any;

  beforeEach(() => {
    mockSettlementRepo = {
      create: mock(),
      findByGroup: mock(),
      findPaginatedByGroup: mock(),
      findById: mock(),
      softDelete: mock(),
    };
    mockGroupRepo = {
      findMembers: mock(),
    };
    settlementService = new SettlementService(mockSettlementRepo, mockGroupRepo);
  });

  describe("createSettlement", () => {
    test("should successfully record settlement", async () => {
      const data: any = {
        amount: 50,
        currency: "VND",
        groupId: "g1",
        receiverId: "u2",
        senderId: "u1",
      };
      mockGroupRepo.findMembers.mockResolvedValue([{ userId: "u1" }, { userId: "u2" }]);
      mockSettlementRepo.create.mockResolvedValue({
        id: "s1",
        ...data,
        settledAt: new Date(),
        createdAt: new Date(),
      });

      const res = await settlementService.create(data);
      expect(res.id).toBe("s1");
    });

    test("should fail if sender or receiver not in group", async () => {
      mockGroupRepo.findMembers.mockResolvedValue([{ userId: "u1" }]);
      const data: any = { groupId: "g1", receiverId: "u99", senderId: "u1" };
      expect(settlementService.create(data)).rejects.toThrow("SENDER_RECEIVER_NOT_IN_GROUP");
    });
  });

  describe("findById", () => {
    test("should return settlement if found", async () => {
      mockSettlementRepo.findById.mockResolvedValue({
        id: "s1",
        amount: 50,
        currency: "VND",
        groupId: "g1",
        receiverId: "u2",
        senderId: "u1",
        settledAt: new Date(),
        createdAt: new Date(),
      });
      const res = await settlementService.findById("s1");
      expect(res.id).toBe("s1");
    });

    test("should throw 404 if not found", async () => {
      mockSettlementRepo.findById.mockResolvedValue(null);
      expect(settlementService.findById("none")).rejects.toThrow("SETTLEMENT_NOT_FOUND");
    });
  });

  describe("findByGroup (Paginated)", () => {
    test("should return paginated settlements", async () => {
      const mockItems = [
        {
          id: "s1",
          amount: 50,
          currency: "VND",
          groupId: "g1",
          receiverId: "u2",
          receiverName: "User 2",
          senderId: "u1",
          senderName: "User 1",
          settledAt: new Date(),
          createdAt: new Date(),
        },
      ];
      mockSettlementRepo.findPaginatedByGroup.mockResolvedValue({
        items: mockItems,
        total: 1,
      });

      const res = await settlementService.findByGroup("g1", { page: 1, limit: 5 });
      expect(res.items).toHaveLength(1);
      expect(res.items[0].senderName).toBe("User 1");
      expect(res.items[0].receiverName).toBe("User 2");
      expect(res.meta.total).toBe(1);
      expect(res.meta.totalPages).toBe(1);
    });
  });

  describe("cancelSettlement", () => {
    test("should successfully soft delete if exists", async () => {
      mockSettlementRepo.softDelete.mockResolvedValue({ id: "s1" });
      await settlementService.cancelSettlement("s1");
      expect(mockSettlementRepo.softDelete).toHaveBeenCalledWith("s1");
    });

    test("should throw 404 if not found", async () => {
      mockSettlementRepo.softDelete.mockResolvedValue(null);
      expect(settlementService.cancelSettlement("none")).rejects.toThrow("SETTLEMENT_NOT_FOUND");
    });
  });
});
