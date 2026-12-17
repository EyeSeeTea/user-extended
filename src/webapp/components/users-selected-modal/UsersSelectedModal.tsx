import React from "react";
import _ from "lodash";
import { ConfirmationDialog, useLoading, useSnackbar } from "@eyeseetea/d2-ui-components";
import { Box, useTheme } from "@material-ui/core";
import { InfoOutlined as InfoOutlinedIcon } from "@material-ui/icons";

import { useAppContext } from "../../contexts/app-context";
import { User } from "../../../domain/entities/User";
import { getUsersToUpdateStatus } from "../../../domain/entities/UserProps";
import i18n from "../../../utils/i18n";

export type UsersSelectedModalProps = {
    isOpen: boolean;
    users: User[];
    onSuccess: () => void;
    onCancel: () => void;
    actionType: ActionType;
};

export type OrgUnitActionType =
    | "assign_to_org_units_capture"
    | "assign_to_org_units_output"
    | "assign_to_org_units_search";

export type RiskyActionType = "remove" | "enable" | "disable" | "reset_password";

export type ActionType = RiskyActionType | OrgUnitActionType | "copy_in_user" | "set_password";

function getMessagesByActionType(actionType: ActionType): {
    title: string;
    description: string;
    success: string;
    help?: string;
} {
    switch (actionType) {
        case "remove":
            return { title: i18n.t("Remove users"), description: "remove", success: i18n.t("Users removed") };
        case "disable":
            return { title: i18n.t("Disable users"), description: "disable", success: i18n.t("Users disabled") };
        case "enable":
            return { title: i18n.t("Enable users"), description: "enable", success: i18n.t("Users enabled") };
        case "reset_password":
            return {
                title: i18n.t("Reset passwords"),
                description: i18n.t("reset the passwords for"),
                success: i18n.t("Passwords have been reset"),
                help: i18n.t("An email will be sent to the users with instructions to reset their password."),
            };
        default:
            return { title: "", description: "", success: "" };
    }
}

function isStatusAction(actionType: ActionType): actionType is "enable" | "disable" {
    return actionType === "enable" || actionType === "disable";
}

/** For enable/disable, only the users not already in the target status are affected. */
export function getAffectedUsers(users: User[], actionType: ActionType): User[] {
    return isStatusAction(actionType) ? getUsersToUpdateStatus(users, { disabled: actionType === "disable" }) : users;
}

function getSkippedMessage(actionType: ActionType, skippedCount: number): string {
    if (skippedCount === 0) return "";
    if (actionType === "disable") {
        return skippedCount === 1
            ? i18n.t("1 selected user is already disabled and will be skipped.")
            : i18n.t("{{n}} selected users are already disabled and will be skipped.", { n: skippedCount });
    }
    return skippedCount === 1
        ? i18n.t("1 selected user is already enabled and will be skipped.")
        : i18n.t("{{n}} selected users are already enabled and will be skipped.", { n: skippedCount });
}

export function formatUserList(users: User[]) {
    const firstThreeUsers = _(users).take(3).value();
    const remainingUsersCount = users.length - firstThreeUsers.length;
    return remainingUsersCount > 0 ? `and ${remainingUsersCount} more` : "";
}

export function getFirstThreeUserNames(users: User[]): string[] {
    return _(users)
        .take(3)
        .map(user => user.username)
        .value();
}

export const UsersSelectedModal: React.FC<UsersSelectedModalProps> = ({
    actionType,
    users,
    isOpen,
    onCancel,
    onSuccess,
}) => {
    const { compositionRoot } = useAppContext();
    const snackbar = useSnackbar();
    const loading = useLoading();
    const theme = useTheme();

    const messages = getMessagesByActionType(actionType);

    const affectedUsers = React.useMemo(() => getAffectedUsers(users, actionType), [users, actionType]);
    const skippedMessage = getSkippedMessage(actionType, users.length - affectedUsers.length);
    const firstThreeUsers = getFirstThreeUserNames(affectedUsers);

    const onSuccessAction = () => {
        snackbar.success(
            i18n.t("{{actionSuccess}}. {{users}} {{remainingCount}}", {
                actionSuccess: messages.success,
                users: firstThreeUsers.join(", "),
                remainingCount: formatUserList(affectedUsers),
            })
        );
        onSuccess();
        loading.hide();
    };

    const onErrorAction = (err: string) => {
        loading.hide();
        snackbar.error(err);
    };

    const onSave = () => {
        loading.show();
        if (actionType === "remove") {
            compositionRoot.users.remove(users.map(user => user.id)).run(() => {
                onSuccessAction();
            }, onErrorAction);
        } else if (isStatusAction(actionType)) {
            compositionRoot.users.saveStatus(affectedUsers, { disabled: actionType === "disable" }).run(() => {
                onSuccessAction();
            }, onErrorAction);
        } else if (actionType === "reset_password") {
            compositionRoot.users.resetPasswords(users).run(() => {
                onSuccessAction();
            }, onErrorAction);
        }
    };

    return (
        <ConfirmationDialog
            isOpen={isOpen}
            onSave={onSave}
            onCancel={onCancel}
            title={
                <Box display="flex" alignItems="center" gridColumnGap={theme.spacing(0.75)}>
                    {messages.title}
                    {messages.help && <InfoOutlinedIcon fontSize="small" color="primary" titleAccess={messages.help} />}
                </Box>
            }
            description={_.compact([
                i18n.t(
                    "Are you sure you want to {{actionDescription}} the selected users? {{users}} {{remainingCount}}",
                    {
                        actionDescription: messages.description,
                        users: firstThreeUsers.join(", "),
                        remainingCount: formatUserList(affectedUsers),
                    }
                ),
                skippedMessage,
            ]).join(" ")}
            saveText={i18n.t("Confirm")}
        />
    );
};
