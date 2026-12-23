import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { UserD2ApiRepository } from "../../../data/repositories/UserD2ApiRepository";
import { MetadataResponse } from "../../../types/d2-api";
import { Future } from "../../entities/Future";
import { User } from "../../entities/User";
import { defaultUserProps } from "../../entities/UserProps";
import { SaveUserStatusUseCase } from "../SaveUserStatusUseCase";

let userRepositoryMock: UserD2ApiRepository;
let saveUserStatusUseCase: SaveUserStatusUseCase;

describe("SaveUserStatusUseCase", () => {
    beforeEach(() => {
        userRepositoryMock = mock(UserD2ApiRepository);
        when(userRepositoryMock.save(anything())).thenReturn(Future.success({ status: "OK" } as MetadataResponse));
        saveUserStatusUseCase = new SaveUserStatusUseCase(instance(userRepositoryMock));
    });

    it("should disable all users in a bulk selection of active users", async () => {
        const users = [givenUser("a", false), givenUser("b", false), givenUser("c", false)];

        const result = await saveUserStatusUseCase.execute(users, { disabled: true }).runAsync();

        expect(result.error).toBeUndefined();
        expect(savedUsers()).toEqual([
            { id: "a", disabled: true },
            { id: "b", disabled: true },
            { id: "c", disabled: true },
        ]);
    });

    it("should only disable the active users of a mixed selection", async () => {
        const users = [givenUser("a", false), givenUser("b", true), givenUser("c", false)];

        const result = await saveUserStatusUseCase.execute(users, { disabled: true }).runAsync();

        expect(result.error).toBeUndefined();
        expect(savedUsers()).toEqual([
            { id: "a", disabled: true },
            { id: "c", disabled: true },
        ]);
    });

    it("should only enable the disabled users of a mixed selection", async () => {
        const users = [givenUser("a", false), givenUser("b", true), givenUser("c", true)];

        const result = await saveUserStatusUseCase.execute(users, { disabled: false }).runAsync();

        expect(result.error).toBeUndefined();
        expect(savedUsers()).toEqual([
            { id: "b", disabled: false },
            { id: "c", disabled: false },
        ]);
    });

    it("should not call the repository when all users already have the target status", async () => {
        const users = [givenUser("a", true), givenUser("b", true)];

        const result = await saveUserStatusUseCase.execute(users, { disabled: true }).runAsync();

        expect(result.error).toBeUndefined();
        verify(userRepositoryMock.save(anything())).never();
    });
});

function savedUsers(): { id: string; disabled: boolean }[] {
    verify(userRepositoryMock.save(anything())).once();
    const [users] = capture(userRepositoryMock.save).last();
    return users.map(user => ({ id: user.id, disabled: user.disabled }));
}

function givenUser(id: string, disabled: boolean): User {
    return new User({ ...defaultUserProps, id, username: id, firstName: id, surname: id, disabled });
}
