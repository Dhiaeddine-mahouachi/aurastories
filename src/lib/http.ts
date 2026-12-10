export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly details?: Record<string, string>, readonly headers?: Record<string, string>) {
    super(message);
  }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

export const MAX_JSON_BYTES = 64 * 1024;

export async function readJson(request: Request, maxBytes = MAX_JSON_BYTES): Promise<Record<string, unknown>> {
  const type = request.headers.get("content-type") || "";
  if (!type.toLowerCase().startsWith("application/json")) throw new ApiError(415, "Expected application/json.");
  const declared = Number(request.headers.get("content-length") || "0");
  if (declared > maxBytes) throw new ApiError(413, "Request body is too large.");
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) throw new ApiError(413, "Request body is too large.");
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new ApiError(400, "Malformed JSON."); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new ApiError(400, "Expected a JSON object.");
  return data as Record<string, unknown>;
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) return json({ ok: false, error: error.message, details: error.details }, error.status, error.headers);
  console.error(JSON.stringify({ level: "error", msg: "unhandled", error: String((error as Error)?.stack || error) }));
  return json({ ok: false, error: "Something went wrong. Your data was not lost — please try again." }, 500);
}
