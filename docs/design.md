# Design

The reference is the live site on `main`. Put your change next to it at 1280 px and 390 px. If a screen does not get better, leave it as it is.

## Look

- Cards are white with a thin `border-border` border and the soft `shadow-card`.
- The black border and hard shadow mark what matters most: the main button, points, the top three ranks, the rank card and the active feed filter. Nothing else gets them.
- Outline buttons have a black border and no shadow. A page has one main button.
- Only the large avatar on a profile has a black ring.
- Orange text uses `text-brand-ink`. The brand orange is too light to read on white.
- The header stays black.
- Colours, shadows and sizes come from `src/app/globals.css`. Do not write new ones in a component.

## Rows

- The pin or checkbox comes first, then the title. Points line up at the end.
- Hovering colours the title of that row. There is no grey box, and a card never changes its children. Lint refuses `group-hover`.
- Long text from people is cut to one or two lines in a list. The full text is one click away.
- If a row opens something, the whole row does.

## Actions

- One small action is an icon button with a `title` and an `aria-label`.
- Two or more small actions on the same thing go in a `…` menu (`ui/menu.tsx`). Approving and rejecting stay visible, because they are the job.
- An action that can be undone happens at once and shows Undo. One that cannot asks first with `ConfirmDialog`.

## Menu, side panel or dialog

| Use                            | For                                                             |
| ------------------------------ | --------------------------------------------------------------- |
| Menu (`ui/menu.tsx`)           | A short list of actions or choices                              |
| Side panel (`ui/sheet.tsx`)    | Something to look at next to the page, such as the pinned tasks |
| Dialog (`ui/dialog.tsx`)       | A form, a confirmation, or the details of one thing             |
| Accordion (`ui/accordion.tsx`) | Groups in the page that people open and close                   |

## Search and filters

Lists work like GitHub: one search box that also takes `name:value`, and one Filter button that writes the same text. Use `ui/filterBar.tsx`. On phones the filters open from the bottom. Typing must never move the search box or take the focus away.

## Use what is there

Look here before writing your own.

| For                                      | Use                                 |
| ---------------------------------------- | ----------------------------------- |
| A form, its fields and its errors        | `useActionForm` and `ui/form.tsx`   |
| A category in a form                     | `task/categorySelect.tsx`           |
| A date or a time                         | `ui/time.tsx`                       |
| A `…` menu                               | `MoreButton` in `ui/menu.tsx`       |
| Asking before something cannot be undone | `ConfirmDialog` in `ui/dialog.tsx`  |
| A row that opens something               | the `open-row` class                |
| A badge somebody earned                  | `badges/badgeChip.tsx`              |
| "1 task", "2 tasks"                      | `countOf` in `lib/utils.ts`         |
| The title of an accordion group          | `GroupTitle` in `ui/accordion.tsx`  |
| Saying that an action failed             | `errorToast` in `lib/errorToast.ts` |

## Phones

- Everything you can tap is at least 44 px high, except controls inside a dense row.
- Buttons next to the search box shrink to their icon, so the row never wraps.
- A table keeps its first and last column. The rest goes under the name.

## Words

Use the glossary in `README.md`. Buttons say what happens ("Take back points"), not "OK" or "Submit".
