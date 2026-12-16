interface Visibility {
  readonly hidden: boolean;
  readonly hiddenBy: string;
  readonly now: Date;
}

export const hiddenValues = ({ hidden, hiddenBy, now }: Visibility) => ({
  hiddenAt: hidden ? now : null,
  hiddenBy: hidden ? hiddenBy : null,
});
