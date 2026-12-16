"use client";

import { Camera, LoaderCircle, X } from "lucide-react";
import Image from "next/image";
import { type FC, useRef, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";
import type { ProofValues } from "~/actions/proof/schema";
import { allowedContentTypes, isAllowedContentType, photoLimits } from "~/config/photo";
import { Button } from "../ui/button";
import { ErrorState } from "../ui/feedback";

interface Props {
  instructions: string | null;
  required: boolean;
  onUploadingChange: (uploading: boolean) => void;
}

interface Preview {
  objectKey: string;
  url: string;
  name: string;
}

const { maxFileSizeBytes, maxPhotosPerProof } = photoLimits;
const uploadResponse = z.object({ objectKey: z.string().min(1) });
const maxMegabytes = Math.floor(maxFileSizeBytes / (1024 * 1024));

export const PhotoPicker: FC<Props> = ({ instructions, required, onUploadingChange }) => {
  const { getValues, setValue } = useFormContext<ProofValues>();
  const objectKeys = useWatch<ProofValues, "objectKeys">({ name: "objectKeys" });
  const folder = useRef<string>(undefined);
  const [previews, setPreviews] = useState<Array<Preview>>([]);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Array<string>>([]);

  const remaining = maxPhotosPerProof - objectKeys.length;

  const setKeys = (keys: Array<string>) => {
    setValue("objectKeys", keys, { shouldValidate: true });
  };

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onUploadingChange(busy);
  };

  const add = async (files: FileList | null) => {
    const picked = Array.from(files ?? []);
    const accepted = picked.slice(0, remaining);

    folder.current ??= crypto.randomUUID();
    const proofRef = folder.current;

    setBusy(true);

    const results = await Promise.all(
      accepted.map(async (file) => {
        const problem = checkFile(file);
        const uploaded = problem ? { error: problem } : await upload(file, proofRef);

        return "error" in uploaded ? { error: `${file.name}: ${uploaded.error}` } : uploaded;
      }),
    );

    const added = results.flatMap((result) => ("error" in result ? [] : [result]));
    const failed = results.flatMap((result) => ("error" in result ? [result.error] : []));

    if (picked.length > accepted.length) {
      failed.push(
        `${String(picked.length - accepted.length)} left out: at most ${String(maxPhotosPerProof)} photos per proof.`,
      );
    }

    setErrors(failed);
    setPreviews((current) => [...current, ...added]);
    setKeys([...getValues("objectKeys"), ...added.map((preview) => preview.objectKey)]);
    setBusy(false);
  };

  const remove = (objectKey: string) => {
    setPreviews((current) => current.filter((preview) => preview.objectKey !== objectKey));
    setKeys(getValues("objectKeys").filter((key) => key !== objectKey));
  };

  return (
    <fieldset className="flex flex-col gap-2 border-0 p-0">
      <legend className="sr-only">{required ? "Photos (required)" : "Photos (optional)"}</legend>
      {instructions && <p className="text-sm text-muted-foreground">{instructions}</p>}

      <ul className="grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5">
        {previews.map((preview) => (
          <li key={preview.objectKey} className="relative aspect-square">
            <Image
              src={preview.url}
              alt={preview.name}
              fill
              unoptimized
              className="rounded-xl border border-border object-cover"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="absolute top-1 right-1 w-8 px-0"
              aria-label={`Remove ${preview.name}`}
              title="Remove"
              onClick={() => {
                remove(preview.objectKey);
              }}
            >
              <X className="size-4" aria-hidden />
            </Button>
          </li>
        ))}
        {remaining > 0 && (
          <li className="aspect-square">
            <label
              htmlFor="photos"
              className="flex size-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-input bg-background text-center text-sm font-semibold text-foreground hover:border-foreground hover:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              {uploading ? (
                <LoaderCircle className="size-5 animate-spin" aria-hidden />
              ) : (
                <Camera className="size-5" aria-hidden />
              )}
              {uploading ? "Uploading…" : "Add photos"}
              <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {objectKeys.length} / {maxPhotosPerProof}
              </span>
              <input
                id="photos"
                type="file"
                multiple
                accept={allowedContentTypes.join(",")}
                disabled={uploading}
                onChange={(event) => {
                  void add(event.target.files);
                  event.target.value = "";
                }}
                className="sr-only"
              />
            </label>
          </li>
        )}
      </ul>
      <p className="text-xs text-muted-foreground">
        JPEG, PNG, or WebP. Up to {maxMegabytes} MB each, {maxPhotosPerProof} photos at most.
      </p>
      {uploading && (
        <p className="sr-only" aria-live="polite">
          Uploading…
        </p>
      )}
      {errors.length > 0 && (
        <ErrorState title="Some photos were not added">
          <ul className="list-none p-0 text-sm text-foreground/80">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </ErrorState>
      )}
    </fieldset>
  );
};

function checkFile(file: File): string | null {
  if (!isAllowedContentType(file.type)) {
    return "only JPEG, PNG, and WebP photos are accepted.";
  }

  if (file.size > maxFileSizeBytes) {
    return `${(file.size / (1024 * 1024)).toFixed(1)} MB is over the ${String(maxMegabytes)} MB limit.`;
  }

  return null;
}

async function upload(file: File, proofRef: string): Promise<Preview | { error: string }> {
  const body = new FormData();

  body.set("file", file);
  body.set("proofRef", proofRef);

  const response = await fetch("/api/photos/upload", {
    method: "POST",
    body,
  }).catch(() => null);

  if (!response?.ok) {
    return { error: "the upload failed. Try again." };
  }

  const uploaded = uploadResponse.safeParse(await response.json().catch(() => null));

  if (!uploaded.success) {
    return { error: "the upload failed. Try again." };
  }

  return {
    objectKey: uploaded.data.objectKey,
    url: URL.createObjectURL(file),
    name: file.name,
  };
}
