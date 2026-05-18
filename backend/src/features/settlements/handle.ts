import Elysia from "elysia";
import { settlementService } from "../../configs/common";
import { SettlementRequestDto } from "./dto/request";
import { ok } from "../../types/error";
import { auth } from "../../middlewares/authentication";

export const settlementHandle = new Elysia({
  name: "settlementHandle",
  prefix: "/settlements",
  tags: ["settlements"],
})
  .use(auth)
  .decorate("settlementService", settlementService)
  .post(
    "/",
    async ({ body, settlementService, status }) => {
      const settlement = await settlementService.create(body);
      return status(201, ok("Settlement recorded successfully", settlement));
    },
    {
      body: SettlementRequestDto.CreateSettlementModel,
    },
  )
  .get(
    "/:id",
    async ({ params, settlementService }) => {
      const settlement = await settlementService.findById(params.id);
      return ok("Settlement found successfully", settlement);
    },
    {
      params: SettlementRequestDto.ParamId,
    },
  )
  .get(
    "/group/:id",
    async ({ params, settlementService }) => {
      const settlements = await settlementService.findByGroup(params.id);
      return ok("Settlements for group retrieved successfully", settlements);
    },
    {
      params: SettlementRequestDto.ParamId,
    },
  )
  .delete(
    "/:id",
    async ({ params, settlementService }) => {
      await settlementService.cancelSettlement(params.id);
      return ok("Settlement cancelled successfully");
    },
    {
      params: SettlementRequestDto.ParamId,
    },
  );
