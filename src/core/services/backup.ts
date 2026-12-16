import type { BackupDestination, PhotoBackupLog } from "../ports/backup";
import type { ClockPort } from "../ports/clock";
import type { ObjectStoragePort } from "../ports/objectStorage";

const BATCH_SIZE = 50;

interface Deps {
  readonly log: PhotoBackupLog;
  readonly storage: ObjectStoragePort;
  readonly destination: BackupDestination;
  readonly clock: ClockPort;
}

export interface BackupOutcome {
  readonly copied: number;
  readonly missing: number;
}

export function createBackupService({ log, storage, destination, clock }: Deps) {
  const backUp = async (objectKey: string): Promise<BackupOutcome> => {
    if ((await storage.stat(objectKey)) === null) {
      await log.recordMissing(objectKey, clock.now());

      return {
        copied: 0,
        missing: 1,
      };
    }

    const { stream } = await storage.getStream(objectKey);

    await destination.upload(objectKey, new Uint8Array(await new Response(stream).arrayBuffer()));
    await log.recordBackedUp(objectKey, clock.now());

    return {
      copied: 1,
      missing: 0,
    };
  };

  const backUpRest = async (done: BackupOutcome): Promise<BackupOutcome> => {
    const batch = await log.photosToBackUp(BATCH_SIZE);

    if (batch.length === 0) {
      return done;
    }

    const outcomes = await Array.fromAsync(batch.values().map(backUp));

    return backUpRest({
      copied: done.copied + outcomes.filter(({ copied }) => copied > 0).length,
      missing: done.missing + outcomes.filter(({ missing }) => missing > 0).length,
    });
  };

  return {
    backUpPhotos: () =>
      backUpRest({
        copied: 0,
        missing: 0,
      }),
  };
}
