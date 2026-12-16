import { z } from "zod";
import { logger } from "~/lib/logging/server";
import { route } from "~/lib/http";

const MAX_BODY_BYTES = 16_000;

const clientErrorReport = z.object({
  error: z.record(z.string(), z.unknown()),
  context: z.record(z.string(), z.unknown()),
});

export const POST = route(async (request) => {
  const body = await request.text();

  if (body.length > MAX_BODY_BYTES) {
    return Response.json({ ok: false }, { status: 413 });
  }

  let payload: unknown;

  try {
    payload = JSON.parse(body);
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const report = clientErrorReport.safeParse(payload);

  if (!report.success) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const { error, context } = report.data;

  logger.error("client.unhandled_error", error, {
    source: context.source ?? "unknown",
    client: context,
  });

  return Response.json({ ok: true });
});
