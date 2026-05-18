import Elysia from "elysia";
import { groupService } from "../../configs/common";
import { GroupRequestDto } from "./dto/request";
import { ok } from "../../types/error";
import { auth } from "../../middlewares/authentication";

export const groupHandle = new Elysia({
  name: "groupHandle",
  prefix: "/groups",
  tags: ["groups"],
})
  .use(auth)
  .decorate("groupService", groupService)
  .get("/", async ({ groupService, user }) => {
    const groups = await groupService.findAllByUser(user.sub);
    return ok("Groups retrieved successfully", groups);
  })
  .post(
    "/",
    async ({ body, groupService, status, user }) => {
      const group = await groupService.create(body, user.sub);
      return status(201, ok("Group created successfully", group));
    },
    {
      body: GroupRequestDto.CreateGroupModel,
    },
  )
  .post(
    "/join",
    async ({ body, groupService, user }) => {
      const group = await groupService.joinByInviteCode(body.code, user.sub);
      return ok("Joined group successfully", group);
    },
    {
      body: GroupRequestDto.JoinGroupModel,
    },
  )
  .get(
    "/:id",
    async ({ params, groupService }) => {
      const group = await groupService.findById(params.id);
      return ok("Group found successfully", group);
    },
    {
      params: GroupRequestDto.ParamId,
    },
  )
  .get(
    "/:id/summary",
    async ({ params, groupService }) => {
      const summary = await groupService.getGroupSummary(params.id);
      return ok("Group summary retrieved successfully", summary);
    },
    {
      params: GroupRequestDto.ParamId,
    },
  )
  .post(
    "/:id/members",
    async ({ params, body, groupService, status }) => {
      const member = await groupService.addMember(params.id, body);
      return status(201, ok("Member added successfully", member));
    },
    {
      body: GroupRequestDto.AddMemberModel,
      params: GroupRequestDto.ParamId,
    },
  )
  .get(
    "/:id/members",
    async ({ params, groupService }) => {
      const members = await groupService.getMembers(params.id);
      return ok("Members retrieved successfully", members);
    },
    {
      params: GroupRequestDto.ParamId,
    },
  )
  .delete(
    "/:id",
    async ({ params, groupService }) => {
      await groupService.deleteGroup(params.id);
      return ok("Group deleted successfully");
    },
    {
      params: GroupRequestDto.ParamId,
    },
  );
