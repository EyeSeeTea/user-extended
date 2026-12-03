import { Maybe } from "../../types/utils";
import { FutureData } from "../entities/Future";
import { CommonFilterParams, PaginatedResponse } from "../entities/PaginatedResponse";
import { Id } from "../entities/Ref";
import { UserRole } from "../entities/UserRole";
import { LocaleCode } from "../entities/UserProps";

export interface UserRoleRepository {
    getAll(): FutureData<UserRole[]>;
    get(options: GetUserRolesParams): FutureData<PaginatedResponse<UserRole>>;
    /* localeCode is the metadata language the description is translated to */
    getAllBy(options: {
        hideUsers: Maybe<Id[]>;
        hideRoles: Maybe<Id[]>;
        localeCode: LocaleCode;
    }): FutureData<UserRole[]>;
}

export type GetUserRolesParams = CommonFilterParams & {
    hideRoles: Maybe<Id[]>;
    hideUsers: Maybe<Id[]>;
    userIds: Maybe<Id[]>;
    hideEmptyUsers?: boolean;
};
