import { User } from "../User";
import { defaultUserProps, getUsersToUpdateStatus, someUsersAreActive, someUsersAreDisabled } from "../UserProps";

const active = (id: string) => new User({ ...defaultUserProps, id, username: id, disabled: false });
const disabled = (id: string) => new User({ ...defaultUserProps, id, username: id, disabled: true });

describe("User status selection helpers", () => {
    it("allows disabling when at least one selected user is active", () => {
        expect(someUsersAreActive([disabled("a"), active("b")])).toBe(true);
        expect(someUsersAreActive([disabled("a"), disabled("b")])).toBe(false);
    });

    it("allows enabling when at least one selected user is disabled", () => {
        expect(someUsersAreDisabled([active("a"), disabled("b")])).toBe(true);
        expect(someUsersAreDisabled([active("a"), active("b")])).toBe(false);
    });

    it("returns only the users whose status differs from the target", () => {
        const users = [active("a"), disabled("b"), active("c")];

        expect(getUsersToUpdateStatus(users, { disabled: true }).map(u => u.id)).toEqual(["a", "c"]);
        expect(getUsersToUpdateStatus(users, { disabled: false }).map(u => u.id)).toEqual(["b"]);
    });
});
