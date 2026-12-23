import { UseCase } from "../../CompositionRoot";
import { Future, FutureData } from "../entities/Future";
import { User } from "../entities/User";
import { getUsersToUpdateStatus } from "../entities/UserProps";
import { UserRepository } from "../repositories/UserRepository";

export class SaveUserStatusUseCase implements UseCase {
    constructor(private userRepository: UserRepository) {}

    /** Users already in the target status are skipped, so mixed selections can be enabled/disabled in bulk. */
    public execute(users: User[], options: SaveUserStatusOptions): FutureData<void> {
        try {
            const usersToUpdate = getUsersToUpdateStatus(users, options).map(user => {
                return options.disabled ? user.disable().getOrThrow() : user.enable().getOrThrow();
            });
            if (usersToUpdate.length === 0) return Future.success(undefined);

            return this.userRepository.save(usersToUpdate).toVoid();
        } catch (error) {
            return Future.error(`${(error as Error).message}`);
        }
    }
}

type SaveUserStatusOptions = { disabled: boolean };
