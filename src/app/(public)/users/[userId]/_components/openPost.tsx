"use client";

import { type FC, type ReactNode, useEffect, useEffectEvent, useState } from "react";
import { openPostAction } from "~/actions/feed";
import { errorToast } from "~/lib/errorToast";
import { useAction } from "~/lib/form";
import { FullPost } from "~/components/feed/fullPost";
import type { FeedEntryView } from "~/lib/feedView";
import { usePost } from "~/components/feed/usePost";

interface OpenedPost {
  entry: FeedEntryView;
  canReact: boolean;
  readOnly: boolean;
}

interface Props {
  postId: string;
  label?: string;
  className?: string;
  children: ReactNode;
}

export const OpenPost: FC<Props> = ({ postId, label, className, children }) => {
  const [opened, setOpened] = useState<(OpenedPost & { openedAt: number }) | null>(null);

  const load = useAction(openPostAction, {
    onSuccess: (post) => {
      setOpened({
        ...post,
        openedAt: Date.now(),
      });
    },
    onError: errorToast,
  });

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={label}
        aria-busy={load.pending || undefined}
        className={className}
        onClick={() => {
          if (!load.pending) {
            load.run({ postId });
          }
        }}
      >
        {children}
      </button>
      {opened && <LoadedPost key={opened.openedAt} {...opened} />}
    </>
  );
};

const LoadedPost: FC<OpenedPost> = ({ entry, canReact, readOnly }) => {
  const post = usePost(entry);

  const show = useEffectEvent(() => {
    if (readOnly) {
      post.setOpen(true);
    } else {
      post.openPost();
    }
  });

  useEffect(() => {
    show();
  }, []);

  return <FullPost entry={entry} post={post} canReact={canReact} readOnly={readOnly} />;
};
