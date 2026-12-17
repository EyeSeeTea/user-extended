import { CopyInUserUseCase, CopyInUserOptions } from "../CopyInUserUseCase";
import { User } from "../../entities/User";
import { mock, instance, when, verify, anything, deepEqual, capture } from "ts-mockito";
import { UserD2ApiRepository } from "../../../data/repositories/UserD2ApiRepository";
import { sourceUser, targetUser } from "./data/user";
import { Future } from "../../entities/Future";
import { Id, TranslatableRef } from "../../entities/Ref";

const SHARED_GROUP_ID = "GZSvMCVowAx";

/* The target's own entries first, then the source's new ones, with the shared group once */
const MERGED_GROUP_IDS = [SHARED_GROUP_ID, "tH0GcNZZ1vW", "B6JNeAQ6akX", "Iqfwd3j2qe5", "gXpmQO6eEOo"];
const MERGED_ROLE_IDS = ["Euq3XfEIEbx", "DRdaVRtwmG5", "cUlTcejWree", "Ufph3mGRmMo"];

let userRepositoryMock: UserD2ApiRepository;
let copyInUserUseCase: CopyInUserUseCase;

describe("CopyInUserUseCase", () => {
    beforeEach(() => {
        userRepositoryMock = mock(UserD2ApiRepository);
        copyInUserUseCase = new CopyInUserUseCase(instance(userRepositoryMock));
    });

    describe("merge", () => {
        it("adds the source groups and roles to the target ones", async () => {
            const options = givenAOptionsToMerge(sourceUser);

            await copyInUserUseCase.execute(options).runAsync();

            const savedUser = whenUserIsSaved();
            expect(idsOf(savedUser.userGroups)).toEqual(MERGED_GROUP_IDS);
            expect(idsOf(savedUser.userRoles)).toEqual(MERGED_ROLE_IDS);
        });

        /* The two users can come from queries that ask for different fields, so the same group
         * arrives with a translated name on one side and without it on the other. Comparing the
         * whole entry would then add it twice, with one id in two rows of the table and twice in
         * the saved payload. */
        it("keeps one entry per id when only the source carries the translated name", async () => {
            const options = givenAOptionsToMerge(givenSourceUserWithTranslatedGroupName());

            await copyInUserUseCase.execute(options).runAsync();

            const savedUser = whenUserIsSaved();
            expect(idsOf(savedUser.userGroups)).toEqual(MERGED_GROUP_IDS);
        });

        it("keeps the target's own entry for a shared group", async () => {
            const options = givenAOptionsToMerge(givenSourceUserWithTranslatedGroupName());

            await copyInUserUseCase.execute(options).runAsync();

            const savedUser = whenUserIsSaved();
            expect(findGroup(savedUser, SHARED_GROUP_ID)?.translatedName).toBeUndefined();
        });
    });

    describe("replace", () => {
        it("replaces the target groups and roles with the source ones", async () => {
            const options = givenAOptionsToReplace();
            const expectedUser = givenAExpectedReplacedUser();

            await copyInUserUseCase.execute(options).runAsync();

            verify(userRepositoryMock.getByIds(options.selectedUsersIds)).once();
            verify(userRepositoryMock.saveInChunks(deepEqual([expectedUser]), anything())).once();
        });
    });
});

function givenAOptionsToReplace(): CopyInUserOptions {
    return givenOptions(sourceUser, "replace");
}

function givenAOptionsToMerge(user: User): CopyInUserOptions {
    return givenOptions(user, "merge");
}

function givenOptions(user: User, updateStrategy: CopyInUserOptions["updateStrategy"]): CopyInUserOptions {
    const selectedUsersIds = [targetUser.id];

    when(userRepositoryMock.getByIds(selectedUsersIds)).thenReturn(Future.success([targetUser]));
    when(userRepositoryMock.saveInChunks(anything(), anything())).thenReturn(Future.success(undefined));

    return {
        user: user,
        selectedUsersIds: selectedUsersIds,
        updateStrategy: updateStrategy,
        accessElements: {
            userGroups: true,
            userRoles: true,
            dataViewOrganisationUnits: false,
            organisationUnits: false,
        },
    };
}

function givenSourceUserWithTranslatedGroupName(): User {
    const userGroups = sourceUser.userGroups.map(group =>
        group.id === SHARED_GROUP_ID ? { ...group, translatedName: "Socio para la Salud Internacional" } : group
    );

    return User.createExisted({ ...sourceUser, userGroups }).getOrThrow();
}

function givenAExpectedReplacedUser(): User {
    return User.createExisted({
        ...targetUser,
        userGroups: sourceUser.userGroups,
        userRoles: sourceUser.userRoles,
    }).getOrThrow();
}

function whenUserIsSaved(): User {
    const [savedUsers] = capture(userRepositoryMock.saveInChunks).last();
    const savedUser = savedUsers[0];
    if (!savedUser) throw new Error("No user was saved");
    return savedUser;
}

function findGroup(user: User, groupId: Id): TranslatableRef | undefined {
    return user.userGroups.find(group => group.id === groupId);
}

function idsOf(refs: TranslatableRef[]): Id[] {
    return refs.map(ref => ref.id);
}
