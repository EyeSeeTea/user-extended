import _ from "lodash";
import { FutureData } from "../entities/Future";
import { User } from "../entities/User";
import { AccessElements, UpdateStrategy, AccessElementsKeys, UserRepository } from "../repositories/UserRepository";
import { Id, NamedRef } from "../entities/Ref";
import { COPY_IN_USER_CHUNK_SIZE } from "../utils/limits";

export class CopyInUserUseCase {
    constructor(private userRepository: UserRepository) {}

    public execute(options: CopyInUserOptions): FutureData<void> {
        return this.getUsersToUpdate(options.selectedUsersIds).flatMap(users => {
            const usersToSave = this.applyCopyToUsers(users, options);
            return this.saveUsers(usersToSave);
        });
    }

    private applyCopyToUsers(usersToUpdate: User[], options: CopyInUserOptions): User[] {
        return usersToUpdate.map(userToUpdate => this.updateUser(userToUpdate, options));
    }

    private getUsersToUpdate(selectedUsersIds: Id[]): FutureData<User[]> {
        return this.userRepository.getByIds(selectedUsersIds);
    }

    private replaceAccessElementsKeys(targetUser: User, sourceUser: User, properties: AccessElementsKeys[]): User {
        const userResult = targetUser.update({ ..._.pick(sourceUser, properties) });

        return userResult.match({
            success: user => {
                return user;
            },
            error: errors => {
                throw new Error(`Error replacing user properties: ${errors.join(", ")}`);
            },
        });
    }

    private mergeAccessElementsKeys(targetUser: User, sourceUser: User, properties: AccessElementsKeys[]): User {
        const pickedSource = _.pick(sourceUser, properties);

        // Custom merge logic to handle arrays
        type AccessElementItem = User[AccessElementsKeys][number];
        const customizer = (objValue: AccessElementItem[], srcValue: AccessElementItem[]) =>
            _.unionWith(objValue, srcValue, _.isEqual);

        // Merge the picked properties into the target user using the custom merge function
        return _.mergeWith(targetUser, pickedSource, customizer);
    }

    private updateUser(targetUser: User, options: CopyInUserOptions): User {
        const sourceUser = options.user;
        // Filter and get keys names of selected user properties to update
        const propertiesToUpdate = _(options.accessElements)
            .pickBy(isSelected => isSelected === true)
            .keys()
            .value() as AccessElementsKeys[];

        switch (options.updateStrategy) {
            case "replace":
                return this.replaceAccessElementsKeys(targetUser, sourceUser, propertiesToUpdate);
            case "merge":
                return this.mergeAccessElementsKeys(targetUser, sourceUser, propertiesToUpdate);
        }
    }

    private saveUsers(users: User[]): FutureData<void> {
        return this.userRepository.saveInChunks(users, COPY_IN_USER_CHUNK_SIZE).toVoid();
    }
}

export type CopyInUserOptions = {
    user: User;
    selectedUsersIds: Id[];
    updateStrategy: UpdateStrategy;
    accessElements: AccessElements;
};
