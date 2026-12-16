"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { type FC, useState } from "react";
import { toast } from "sonner";
import { toggleLikeAction } from "~/actions/feed";
import { useAction } from "~/lib/form";
import { cn } from "~/lib/utils";
import { Button } from "../ui/button";

interface LikeState {
  liked: boolean;
  count: number;
}

const flip = ({ liked, count }: LikeState): LikeState => ({
  liked: !liked,
  count: count + (liked ? -1 : 1),
});

export function useLike(proofId: string, liked: boolean, count: number) {
  const [state, setState] = useState<LikeState>({
    liked,
    count,
  });

  const { run, pending } = useAction(toggleLikeAction, {
    onSuccess: (result) => {
      setState({
        liked: result.liked,
        count: result.likeCount,
      });
    },
    onError: (message) => {
      setState(flip);
      toast.error(message);
    },
  });

  const toggle = () => {
    setState(flip);
    run({ proofId });
  };

  return {
    ...state,
    pending,
    toggle,
  };
}

interface Props {
  like: ReturnType<typeof useLike>;
  disabled: boolean;
}

export const LikeButton: FC<Props> = ({ like, disabled }) => {
  const content = (
    <>
      <Heart
        aria-hidden="true"
        className={cn("size-5!", like.liked && "fill-primary text-primary")}
      />
      <span className="tabular-nums">{like.count}</span>
    </>
  );

  if (disabled) {
    return (
      <Button asChild variant="ghost">
        <Link href="/login" aria-label={`Sign in to like this post, ${String(like.count)} likes`}>
          {content}
        </Link>
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      onClick={like.toggle}
      disabled={like.pending}
      aria-pressed={like.liked}
      aria-label={like.liked ? "Remove your like" : "Like this post"}
    >
      {content}
    </Button>
  );
};
