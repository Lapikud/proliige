import {
  userCanBrowseTasks,
  userCanManageTasks,
  userCanReviewProofs,
  userCanSubmitProof,
  userCanSuggestTasks,
} from "~/domain/rules";
import type { User } from "~/domain/user";

export interface NavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon: "feed" | "tasks" | "proofs" | "review" | "manage" | "profile" | "signIn";
  count?: number;
  countLabel?: string;
  quietCount?: boolean;
  only?: "desktop" | "mobile";
}

export function navItemsFor(
  user: User | null,
  reviewRequests = 0,
  pendingProofs = 0,
): Array<NavItem> {
  const items: Array<NavItem | false> = [
    {
      href: "/",
      label: "Feed",
      icon: "feed",
    },
    userCanBrowseTasks(user) && {
      href: "/tasks",
      label: "Tasks",
      icon: "tasks",
    },
    !userCanBrowseTasks(user) &&
      userCanSuggestTasks(user) && {
        href: "/tasks/suggest",
        label: "Suggest a task",
        shortLabel: "Suggest",
        icon: "tasks",
      },
    userCanSubmitProof(user) && {
      href: "/proofs",
      label: "My proofs",
      shortLabel: "Proofs",
      icon: "proofs",
    },
    userCanReviewProofs(user) && {
      href: "/admin/review",
      label: "Review",
      icon: "review",
      count: reviewRequests > 0 ? reviewRequests : pendingProofs,
      countLabel: reviewRequests > 0 ? "requested from you" : "waiting for review",
      quietCount: reviewRequests === 0,
    },
    userCanManageTasks(user) && {
      href: "/admin/tasks",
      label: "Manage",
      icon: "manage",
    },
    user !== null && {
      href: `/users/${user.id}`,
      label: "Profile",
      icon: "profile",
      only: "mobile",
    },
    user === null && {
      href: "/login",
      label: "Sign in",
      icon: "signIn",
      only: "mobile",
    },
  ];

  return items.filter((item) => item !== false);
}

export function startPageFor(user: User): string {
  if (userCanReviewProofs(user)) {
    return "/admin/review";
  }
  if (userCanBrowseTasks(user)) {
    return "/tasks";
  }

  return "/";
}
