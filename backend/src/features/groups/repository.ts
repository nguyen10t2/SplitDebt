import type {
  GroupEntity,
  GroupMemberEntity,
  NewGroupEntity,
  NewGroupMemberEntity,
} from "./schema";
import type { DbType } from "../../configs/db";

export interface GroupRepository {
  create(data: NewGroupEntity, db?: DbType): Promise<GroupEntity>;
  findById(id: string, db?: DbType): Promise<GroupEntity | undefined>;
  addMember(
    data: NewGroupMemberEntity,
    db?: DbType,
  ): Promise<GroupMemberEntity>;
  findMembers(
    groupId: string,
    db?: DbType,
  ): Promise<(GroupMemberEntity & { fullName: string })[]>;
  findByInviteCode(code: string, db?: DbType): Promise<GroupEntity | undefined>;
  findAllByUser(
    userId: string,
    db?: DbType,
  ): Promise<(GroupEntity & { userBalance?: number })[]>;
  softDelete(id: string, db?: DbType): Promise<GroupEntity | undefined>;
}
