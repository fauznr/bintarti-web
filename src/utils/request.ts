/**
 * Safely parses a JSON request body and guarantees it is a non-null plain object.
 * Returns null if the body is malformed JSON, empty, null, an array, or a primitive,
 * allowing API routes to respond with HTTP 400 instead of an unhandled HTTP 500.
 */
export async function parseJsonObject(
  request: Request
): Promise<Record<string, any> | null> {
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, any>;
  } catch {
    return null;
  }
}
