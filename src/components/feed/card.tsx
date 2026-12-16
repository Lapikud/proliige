"use client";

import { type FC, useState } from "react";
import { cn } from "~/lib/utils";
import { Card, CardNote } from "../ui/card";
import { ClampedText } from "./clampedText";
import { FullPost } from "./fullPost";
import type { FeedEntryView } from "~/lib/feedView";
import { OffFeedNotice } from "./offFeedNotice";
import { PhotoCarousel } from "./photoCarousel";
import { PostActions } from "./postActions";
import { PostHeader } from "./postHeader";
import { PostMenu } from "./postMenu";
import { usePost } from "./usePost";

interface Props {
  entry: FeedEntryView;
  canReact: boolean;
  canModerate: boolean;
  viewerId: string | null;
}

export const FeedCard: FC<Props> = ({ entry, canReact, canModerate, viewerId }) => {
  const post = usePost(entry);
  const [removed, setRemoved] = useState(entry.offFeed === "removed");
  const taskOffFeed = entry.offFeed === "task";
  const offFeed = removed || taskOffFeed;
  const [unapproved, setUnapproved] = useState(false);
  const showMenu = canModerate || (viewerId !== null && viewerId !== entry.user.id);

  const openPost = () => {
    post.openPost();
  };

  if (unapproved) {
    return (
      <CardNote>
        Unapproved {entry.user.displayName}&rsquo;s {entry.taskTitle}. The points were taken back.
      </CardNote>
    );
  }

  return (
    <Card
      className={cn(
        "overflow-hidden",
        entry.photoUrls.length === 0 && !post.comments.open && "pb-4",
        offFeed && "border-dashed bg-muted",
      )}
    >
      {offFeed && <OffFeedNotice removed={removed} />}
      <PostHeader entry={entry}>
        {showMenu && (
          <PostMenu
            proofId={entry.proofId}
            taskTitle={entry.taskTitle}
            points={entry.points}
            hidden={removed}
            canHide={!taskOffFeed}
            reported={entry.reportedByUser}
            canModerate={canModerate}
            onHiddenChange={setRemoved}
            onUnapproved={() => {
              setUnapproved(true);
            }}
          />
        )}
      </PostHeader>

      <PhotoCarousel
        urls={entry.photoUrls}
        alt={`Photo for ${entry.taskTitle}`}
        onOpen={post.openPost}
      />

      <WrittenAnswer entry={entry} onMore={openPost} />

      <Completed entry={entry} onOpen={openPost} />

      <PostActions post={post} postId={entry.proofId} canReact={canReact} />

      <FullPost entry={entry} post={post} canReact={canReact} />
    </Card>
  );
};

interface CompletedProps {
  readonly entry: FeedEntryView;
  readonly onOpen: () => void;
}

const Completed: FC<CompletedProps> = ({ entry, onOpen }) => (
  <p
    className={cn("px-4 leading-relaxed", {
      "pt-2 pb-4 text-sm text-muted-foreground": !!entry.textAnswer,
      "py-4 text-lg text-pretty wrap-break-word sm:text-xl md:text-2xl":
        !entry.textAnswer && entry.photoUrls.length === 0,
      "pt-1 pb-4 text-sm": !entry.textAnswer && entry.photoUrls.length > 0,
    })}
  >
    Completed{" "}
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="text-left font-bold text-brand-ink hover:underline"
    >
      {entry.taskTitle}
    </button>
    {entry.taskRemoved ? " (removed)" : ""}.
  </p>
);

interface WrittenAnswerProps {
  readonly entry: FeedEntryView;
  readonly onMore: () => void;
}

const WrittenAnswer: FC<WrittenAnswerProps> = ({ entry, onMore }) =>
  entry.textAnswer && (
    <ClampedText
      text={entry.textAnswer}
      markdown={entry.textMarkdown}
      onMore={onMore}
      className={cn(
        "px-4",
        entry.photoUrls.length === 0 ? "pt-2 text-lg sm:text-xl md:text-2xl" : "pt-1 text-base",
      )}
    />
  );
