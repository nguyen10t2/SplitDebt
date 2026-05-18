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
      findById: mock(),
      softDelete: mock(),
    };
    mockGroupRepo = {
      findMembers: mock(),
    };
    settlementService = new SettlementService(
      mockSettlementRepo,
      mockGroupRepo,
    );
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
      mockGroupRepo.findMembers.mockResolvedValue([
        { userId: "u1" },
        { userId: "u2" },
      ]);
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
      expect(settlementService.create(data)).rejects.toThrow(
        "Người gửi hoặc người nhận không thuộc nhóm này",
      );
    });
  });

  describe("cancelSettlement", () => {
    test("should throw 404 if not found", async () => {
      mockSettlementRepo.softDelete.mockResolvedValue(null);
      expect(settlementService.cancelSettlement("none")).rejects.toThrow(
        "Khoản thanh toán không tồn tại hoặc đã bị hủy",
      );
    });
  });
});
