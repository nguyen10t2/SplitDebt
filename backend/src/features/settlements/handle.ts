import Elysia from "elysia";
import { settlementService } from "../../configs/common";
import { SettlementRequestDto } from "./dto/request";
import { ok } from "../../types/error";
import { auth } from "../../middlewares/authentication";
import { SharedDto } from "../../types/shared";

export const settlementHandle = new Elysia({
  name: "settlementHandle",
  prefix: "/settlements",
  tags: ["settlements"],
})
  .use(auth)
  .decorate("settlementService", settlementService)
  .post(
    "/",
    async ({ body, settlementService, status, user }) => {
      const settlement = await settlementService.create(body, user.sub);
      return status(201, ok("Settlement recorded successfully", settlement));
    },
    {
      body: SettlementRequestDto.CreateSettlementModel,
    },
  )
  .get(
    "/:id",
    async ({ params, settlementService, user }) => {
      const settlement = await settlementService.findById(params.id, user.sub);
      return ok("Settlement found successfully", settlement);
    },
    {
      params: SettlementRequestDto.ParamId,
    },
  )
  .get(
    "/group/:id",
    async ({ params, settlementService, query, user }) => {
      const result = await settlementService.findByGroup(params.id, user.sub, query);
      return ok("Settlements for group retrieved successfully", result);
    },
    {
      params: SettlementRequestDto.ParamId,
      query: SharedDto.PaginationQuery,
    },
  )
  .delete(
    "/:id",
    async ({ params, settlementService, user }) => {
      await settlementService.cancelSettlement(params.id, user.sub);
      return ok("Settlement cancelled successfully");
    },
    {
      params: SettlementRequestDto.ParamId,
    },
  );
