import type { AdminDirectoryPort, NotificationPort } from "../ports/notification";
import type { ClockPort } from "../ports/clock";
import type { ProofRepository } from "../ports/proof";
import type { TaskRepository } from "../ports/task";
import type { PhotoService } from "./photo";

export interface ProofServiceDeps {
  readonly proofs: ProofRepository;
  readonly tasks: TaskRepository;
  readonly photos: PhotoService;
  readonly notifications: NotificationPort;
  readonly admins: AdminDirectoryPort;
  readonly clock: ClockPort;
}
