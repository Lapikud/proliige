# Proliige: SPEC

What the app does and the rules it must keep. This file explains what the code is for.

## Purpose

Proliige ("pro member") is Lapikud's membership app. Lapikud pixels do things for the club: tidy the room, run an event, restock the fridge. The app lists those tasks, lets pixels prove they did one, lets the board approve it, and turns approvals into points. The feed and leaderboard make the work visible to everyone.

## People

Everyone signs in with their existing FreeIPA account. The app never creates or stores passwords. A user's role comes from their FreeIPA groups on each sign-in (`src/config/access.ts`):

| Role    | Groups              | Summary                          |
| ------- | ------------------- | -------------------------------- |
| Visitor | not signed in       | Reads public pages               |
| Account | any other FreeIPA   | Likes, comments, gets notified   |
| Member  | `pixels`, `members` | Does tasks and submits proofs    |
| Pixel   | `pixels`            | A member who may add own tasks   |
| Admin   | `team_juhatus`      | Reviews proofs and manages tasks |

Admin replaces member: someone in both groups is an admin and never submits proofs, so nobody approves their own work.

## Permissions

Every permission is a named rule in `src/domain/rules.ts`. Services enforce them; pages and navigation ask the same rules to decide what to show.

| Rule                       | Who                                        |
| -------------------------- | ------------------------------------------ |
| `userCanViewFeed`          | Everyone                                   |
| `userCanViewLeaderboard`   | Everyone                                   |
| `userCanViewProfiles`      | Everyone                                   |
| `userCanReactToProofs`     | Signed in                                  |
| `userCanReadNotifications` | Signed in                                  |
| `userCanBrowseTasks`       | Members                                    |
| `userCanSubmitProof`       | Members                                    |
| `userCanAddOwnTask`        | Pixels                                     |
| `userCanReviewProofs`      | Admins                                     |
| `userCanManageTasks`       | Admins                                     |
| `userCanManageCategories`  | Admins                                     |
| `userCanManagePixels`      | Admins                                     |
| `userCanDeleteComment`     | The comment's author, or an admin          |
| `userCanViewPhoto`         | Everyone if approved; else owner or admins |

After signing in, admins land on the review queue, members on tasks, everyone else on the feed.

## Tasks

A task has a title, description, category, points, a completion policy, and optionally required photos with instructions. Admins create, edit and archive tasks. An archived task accepts no new proofs but keeps its history and points.

### Pinned tasks

Pixels can pin the tasks they want to do. A button next to the search box opens them in a side panel, with the total points they would give. Pins are private and do not reserve the task. A task leaves the panel once it is done or taken.

For a repeatable task the pixel also chooses how many times they plan to do it, up to 99. The page shows the points that gives and, with a cooldown, the shortest time it takes. The count is the pixel's own plan and does not go down when a proof is approved.

### Completion policies

A policy decides whether a member may submit a proof (`src/domain/completionPolicy.ts`). Pending and approved proofs count; rejected ones do not.

| Policy          | A new proof is refused when                                     |
| --------------- | --------------------------------------------------------------- |
| `single_winner` | Anyone has a pending or approved proof for it                   |
| `one_per_user`  | This member already has an approved proof                       |
| `repeatable`    | This member's last approval is younger than the task's cooldown |

On top of the policy, a proof is always refused when the task is archived or the member already has a pending proof for it.

The check runs twice: once in the service for a quick answer, and again in the database transaction with the task row locked, so two simultaneous submissions cannot both get through.

## Proofs

1. A member picks a task, uploads photos straight to storage, and submits.
2. The proof is **pending**. The member may request admins as reviewers, like reviewers on a pull request, when submitting or at any time while the proof waits.
3. Any admin may approve or reject any pending proof, requested or not. A rejection may carry a reason.
4. **Approved**: the task's points are written to the points ledger once, and the proof appears in the feed.
5. **Rejected**: nothing is awarded, and the member may submit again if the policy allows.

A proof is reviewed once; a second review of the same proof changes nothing.

### Own tasks

A pixel can add an own task for work that is not on the task list (`/tasks/new`): a title, details, category, suggested points and optional photos. This creates a task only they did (`tasks.created_by` is the pixel) with a pending proof on it, so it goes through the normal review queue, feed and points ledger. Own tasks never show in the task lists.

The reviewer may change the points when approving; the task's points are updated to match. Only own tasks accept a points override. Rejecting the proof archives the own task, so it cannot be resubmitted.

From the details of an approved own task, an admin can add it to the task list. This opens the New task form already filled in and creates a separate task; the original proof and its points stay as they are.

### Photos

- JPEG, PNG or WebP; size and count limits come from `NEXT_PUBLIC_PHOTO_MAX_FILE_SIZE_BYTES` and `NEXT_PUBLIC_PHOTO_MAX_PER_PROOF` (default 5 MB, 5 photos).
- A task either requires photos or refuses them.
- Photos are uploaded through the app, and a member can only attach photos they uploaded.
- The bucket is private. The app serves photos itself and applies `userCanViewPhoto`.

## Feed and reactions

The feed shows approved proofs, newest first, 20 per page, filterable by one category. Signed-in users can like a proof and comment on it:

- Comments are at most 500 characters, and at most 5 per minute per user.
- Comments are soft-deleted by their author or an admin.
- Only approved proofs accept likes and comments.

## Leaderboard and user pages

The leaderboard ranks users by points, ties broken by name. It shows all time or this month, where the month starts in Europe/Tallinn time. The top three are marked gold, silver and bronze.

Admins manage everything from `/admin`, which leads to tasks, badges, contributions and pixels. Contributions lists the recognitions that are still standing and is where admins recognize several pixels at once.

Admins have a list of every pixel at `/admin/pixels`, including excluded pixels and pixels without points. A pixel appears there after signing in once. For each pixel it shows the total points, the last task or contribution that still counts, and when their points last changed. On a user's page, admins see every award in the points ledger instead of the public history: what it was for, who gave it, and whether it was reversed. From there they can recognize the pixel, unapprove a proof, and edit, hide or take back a recognition. The awards that are not reversed always add up to the user's points.

Each user has a public page at `/users/[userId]` with their rank, points, number of completed tasks, a chart of their points, and their completed tasks.

Points that were given open the post they came from, in the history on a user's page. A post that is off the feed opens only for admins and the pixel who did the work, who sees it without likes and comments. An unapproved proof or a taken-back recognition has no post to open.

A pixel's own profile also shows their rejected proofs and the ones awaiting review, and their history includes posts that are off the feed. Other pixels and visitors see none of these.

Admins see the list of points given on a pixel's page instead of the history. Each row opens the audit details of the proof or recognition: who gave the points and when, the proof itself, and who took the points back. This includes unapproved proofs and taken-back recognitions.

## Search and filters

The task list, Manage tasks, Manage pixels and the review queue share one search box. Plain words search the text; `name:value` filters, for example `category:helpdesk is:pinned points:>50 sort:name`. The Filter button next to the box writes the same filters.

- Different filters must all match. `category:helpdesk,kultuur` matches either value, `-is:done` excludes one, and values with spaces go in quotes.
- `points:` takes a number, `>50`, `<=50` or `10..100`.
- Archived tasks stay hidden until `is:archived` is asked for.
- The search is kept in the page address, so it can be shared and survives going back.
- The review queue filters on the server, so it searches every reviewed proof and not only the latest 25.

## Notifications

Stored in PostgreSQL, shown in the app live, and sent as Web Push when the browser allows it and push is configured.

| Event              | Who is notified                                 |
| ------------------ | ----------------------------------------------- |
| Review requested   | Each requested reviewer                         |
| Proof approved     | The proof's owner, with the points earned       |
| Proof rejected     | The proof's owner, with the reason if any       |
| Comment on a proof | The proof's owner, unless they wrote it         |
| Reply in a thread  | Earlier commenters, except the writer and owner |

A proof submitted without requested reviewers notifies nobody; it waits in the review queue. While it waits, its owner can request reviewers from their profile, and only the newly added ones are notified.

## Background jobs

Run by pg-boss in the app's own database:

- `push-delivery`: one job per browser per notification, retried with backoff.
- `photo-backup`: every Sunday at 03:00 Europe/Tallinn, copies photos not yet backed up from Garage to Nextcloud. It is off unless Nextcloud is configured.

## Configuration

Every setting is listed in `.env.example` and validated at startup by `src/env.config.ts`. Groups of settings are all-or-nothing: Garage (unless storage is `memory`), Nextcloud, and Web Push.
