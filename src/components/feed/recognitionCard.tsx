"use client";

import { Award } from "lucide-react";
import { type FC, useState } from "react";
import type { RecognitionBadge } from "~/core/ports/recognition";
import { cn } from "~/lib/utils";
import { Card, CardNote } from "../ui/card";
import { ClampedText } from "./clampedText";
import { FullPost } from "./fullPost";
import type { FeedEntryView } from "~/lib/feedView";
import { OffFeedNotice } from "./offFeedNotice";
import { PostActions } from "./postActions";
import { PostHeader } from "./postHeader";
import { RecognitionExtras, RecognitionSubtitle } from "./recognitionDetails";
import { RecognitionMenu } from "./recognitionMenu";
import { usePost } from "./usePost";

interface Props {
  entry: FeedEntryView;
  canReact: boolean;
  canModerate: boolean;
  badges: ReadonlyArray<RecognitionBadge>;
}

export const RecognitionCard: FC<Props> = ({
  entry: initialEntry,
  canReact,
  canModerate,
  badges,
}) => {
  const [entry, setEntry] = useState(initialEntry);
  const [removed, setRemoved] = useState(initialEntry.offFeed === "removed");
  const [takenBack, setTakenBack] = useState(false);
  const post = usePost(entry);

  const openPost = () => {
    post.openPost();
  };

  if (takenBack) {
    return (
      <CardNote>
        Took back {entry.points} points from {entry.user.displayName}&rsquo;s recognition.
      </CardNote>
    );
  }

  return (
    <Card
      className={cn(
        "overflow-hidden",
        !post.comments.open && "pb-2",
        removed && "border-dashed bg-muted",
      )}
    >
      {removed && <OffFeedNotice removed />}
      <PostHeader entry={entry} subtitle={<RecognitionSubtitle entry={entry} />}>
        {canModerate && (
          <RecognitionMenu
            editing={{
              id: entry.proofId,
              recipientName: entry.user.displayName,
              description: entry.recognitionDescription ?? "",
              descriptionMarkdown: entry.textMarkdown,
              points: entry.points,
              badgeLabels: (entry.badges ?? []).map(({ label }) => label),
              links: entry.achievementLinks ?? [],
            }}
            badges={badges}
            hidden={removed}
            onHiddenChange={setRemoved}
            onSaved={(saved) => {
              setEntry({
                ...entry,
                recognitionDescription: saved.description,
                textMarkdown: saved.descriptionMarkdown,
                achievementLinks: saved.links,
                badges: saved.badges,
              });
            }}
            onTakenBack={() => {
              setTakenBack(true);
            }}
          />
        )}
      </PostHeader>
      <div className="px-4">
        <button
          type="button"
          onClick={openPost}
          aria-haspopup="dialog"
          className="mb-2 flex items-center gap-2 text-sm font-bold text-brand-ink hover:underline"
        >
          <Award aria-hidden="true" className="size-4" /> Contribution recognized
        </button>
        <ClampedText
          text={entry.recognitionDescription ?? ""}
          markdown={entry.textMarkdown}
          onMore={openPost}
        />
        <RecognitionExtras entry={entry} />
      </div>
      <PostActions post={post} postId={entry.proofId} canReact={canReact} />
      <FullPost entry={entry} post={post} canReact={canReact} />
    </Card>
  );
};
