import { accessConfig } from "~/config/access";

export type Role = "member" | "pixel" | "admin";

export interface User {
  readonly id: string;
  readonly ipaUniqueId: string;
  readonly uid: string;
  readonly displayName: string;
  readonly excluded: boolean;
  readonly roles: ReadonlyArray<Role>;
}

export interface PublicUserView {
  readonly id: string;
  readonly displayName: string;
}

export interface UserProfileView extends PublicUserView {
  readonly excluded: boolean;
}

export interface PixelOverview extends UserProfileView {
  readonly totalPoints: number;
  readonly approvedProofs: number;
  readonly pendingProofs: number;
  readonly lastUpdatedAt: Date | null;
  readonly lastAward: string | null;
}

export const toPublicUser = ({ id, displayName }: PublicUserView): PublicUserView => ({
  id,
  displayName,
});

export const toProfileView = ({ id, displayName, excluded }: User): UserProfileView => ({
  id,
  displayName,
  excluded,
});

export function hasRole(user: User | null, role: Role): user is User {
  return user?.roles.includes(role) ?? false;
}

export function rolesForGroups(groups: ReadonlyArray<string>, config = accessConfig): Array<Role> {
  const normalised = new Set(groups.map((group) => group.trim().toLowerCase()));

  const inAny = (configured: ReadonlyArray<string>) =>
    configured.some((group) => normalised.has(group.trim().toLowerCase()));

  if (inAny(config.adminGroups)) {
    return ["admin"];
  }

  if (inAny(config.pixelGroups)) {
    return ["member", "pixel"];
  }

  if (inAny(config.memberGroups)) {
    return ["member"];
  }

  return [];
}
