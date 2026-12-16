import { isOnFeed, type PhotoRef } from "~/domain/proof";
import { forbidden, notFound, proofNotFound, validation } from "~/domain/errors";
import {
  buildPhotoObjectKey,
  describePhotoFailure,
  extensionForContentType,
  validatePhotoBytes,
} from "~/domain/photo";
import { userCanSubmitProof, userCanViewFeed, userCanViewPhoto } from "~/domain/rules";
import type { ProofRepository } from "../ports/proof";
import type { ObjectStoragePort } from "../ports/objectStorage";
import { guard } from "../guard";

export interface PhotoServiceDeps {
  readonly storage: ObjectStoragePort;
  readonly proofs: ProofRepository;
}

const SNIFF_LENGTH = 16;

export function createPhotoService(deps: PhotoServiceDeps) {
  return {
    uploadPhoto: guard(
      userCanSubmitProof,
      async (
        user,
        input: {
          proofRef: string;
          bytes: Uint8Array;
        },
      ) => {
        const result = validatePhotoBytes(
          input.bytes.subarray(0, SNIFF_LENGTH),
          input.bytes.length,
        );

        if (!result.ok) {
          throw validation(describePhotoFailure(result.failure));
        }

        const objectKey = buildPhotoObjectKey(
          user.id,
          input.proofRef,
          extensionForContentType(result.contentType),
        );

        await deps.storage.put(objectKey, input.bytes, result.contentType);

        return { objectKey };
      },
    ),

    async verifyPhotos(objectKeys: ReadonlyArray<string>): Promise<Array<PhotoRef>> {
      const checked = await Promise.all(
        objectKeys.map(async (objectKey) => {
          const info = await deps.storage.stat(objectKey);

          if (info === null) {
            return {
              objectKey,
              missing: true as const,
            };
          }

          const leading = await deps.storage.readLeadingBytes(objectKey, SNIFF_LENGTH);

          return {
            objectKey,
            info,
            result: validatePhotoBytes(leading, info.sizeBytes),
          };
        }),
      );

      const present = checked.map((item) => {
        if ("missing" in item) {
          throw validation("An uploaded photo could not be found. Try again.");
        }

        return item;
      });

      const refused = present.find(({ result }) => !result.ok);

      if (refused && !refused.result.ok) {
        await deps.storage.remove(refused.objectKey).catch(() => undefined);
        throw validation(describePhotoFailure(refused.result.failure));
      }

      return present.flatMap(({ objectKey, info, result }) =>
        result.ok
          ? [
              {
                objectKey,
                contentType: result.contentType,
                sizeBytes: info.sizeBytes,
              },
            ]
          : [],
      );
    },

    openPhoto: guard(
      userCanViewFeed,
      async (
        user,
        input: {
          proofId: string;
          photoId: string;
        },
      ) => {
        const found = await deps.proofs.findForFeed(input.proofId);

        if (found === null) {
          throw proofNotFound();
        }

        const photos = await deps.proofs.listPhotos(found.proof.id);
        const match = photos.find((e) => e.id === input.photoId);

        if (match === undefined) {
          throw notFound("That photo is not part of this proof.");
        }

        const onFeed = isOnFeed(found.proof, { showOnFeed: found.taskShowOnFeed });

        if (
          !userCanViewPhoto(user, {
            userId: found.proof.userId,
            onFeed,
          })
        ) {
          throw forbidden("You are not allowed to view this photo.");
        }

        return deps.storage.getStream(match.objectKey);
      },
    ),
  };
}

export type PhotoService = ReturnType<typeof createPhotoService>;
