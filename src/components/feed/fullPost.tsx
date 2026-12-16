import { Award } from "lucide-react";
import type { FC } from "react";
import { cn } from "~/lib/utils";
import { UserText } from "../ui/markdown";
import type { FeedEntryView } from "~/lib/feedView";
import { PostDialog } from "./postDialog";
import { RecognitionExtras, RecognitionSubtitle } from "./recognitionDetails";
import type { Post } from "./usePost";

interface Props {
  entry: FeedEntryView;
  post: Post;
  canReact: boolean;
  readOnly?: boolean;
}

export const FullPost: FC<Props> = ({ entry, ...dialog }) =>
  entry.kind === "recognition" ? (
    <PostDialog
      entry={entry}
      {...dialog}
      title={`${entry.user.displayName} was recognized`}
      subtitle={<RecognitionSubtitle entry={entry} />}
    >
      <p className="flex items-center gap-2 text-sm font-bold text-brand-ink">
        <Award aria-hidden="true" className="size-4" /> Contribution recognized
      </p>
      <UserText
        text={entry.recognitionDescription ?? ""}
        markdown={entry.textMarkdown}
        className="text-xl leading-relaxed text-pretty sm:text-2xl"
      />
      <RecognitionExtras entry={entry} />
    </PostDialog>
  ) : (
    <PostDialog
      entry={entry}
      {...dialog}
      title={`${entry.user.displayName} completed ${entry.taskTitle}`}
    >
      {entry.textAnswer && (
        <UserText
          text={entry.textAnswer}
          markdown={entry.textMarkdown}
          className={cn(
            "leading-relaxed text-pretty",
            entry.photoUrls.length > 0 ? "text-lg" : "text-xl sm:text-2xl",
          )}
        />
      )}
      <p className="text-sm text-muted-foreground">
        Completed <span className="font-bold text-brand-ink">{entry.taskTitle}</span>
        {entry.taskRemoved ? " (removed)" : ""}.
      </p>
    </PostDialog>
  );
