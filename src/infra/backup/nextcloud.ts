import { dirname } from "node:path/posix";
import { createClient, type WebDAVClient } from "webdav";
import type { BackupDestination } from "~/core/ports/backup";

export interface NextcloudSettings {
  readonly url: string;
  readonly username: string;
  readonly password: string;
  readonly basePath: string;
}

export function createNextcloudBackup(settings: NextcloudSettings): BackupDestination {
  const client = createClient(settings.url, {
    username: settings.username,
    password: settings.password,
  });

  let base = settings.basePath;

  while (base.endsWith("/")) {
    base = base.slice(0, -1);
  }

  return {
    async upload(path, contents) {
      const target = `${base}/${path}`;

      await ensureDirectory(client, dirname(target));
      await client.putFileContents(target, Buffer.from(contents), { overwrite: true });
    },
  };
}

async function ensureDirectory(client: WebDAVClient, path: string): Promise<void> {
  const segments = path.split("/").filter((part) => part.length > 0);
  const paths = segments.map((_, index) => `/${segments.slice(0, index + 1).join("/")}`);

  await Array.fromAsync(
    paths.values().map(async (directory) => {
      if (!(await client.exists(directory))) {
        await client.createDirectory(directory);
      }
    }),
  );
}
