export const contactLimits = { name: 100, email: 254, subject: 150, message: 4000 } as const;
export const maxContactBytes = 24 * 1024;

export function isEmail(value: string) {
  return value.length <= contactLimits.email && /^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(value);
}

export function parseContactInput(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const form = value as Record<string, unknown>;
  const read = (key: keyof typeof contactLimits) => typeof form[key] === "string" ? form[key].trim() : "";
  const fields = { name: read("name"), email: read("email"), subject: read("subject"), message: read("message") };
  if (!fields.name || !fields.subject || !isEmail(fields.email) || fields.message.length < 10 || /[\r\n]/.test(fields.subject)) return null;
  if (Object.entries(contactLimits).some(([key, max]) => fields[key as keyof typeof contactLimits].length > max)) return null;
  return fields;
}

export async function readContactBody(request: Request): Promise<{ payload: unknown } | { status: 400 | 413 | 415 }> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return { status: 415 };
  if (Number(request.headers.get("content-length")) > maxContactBytes) return { status: 413 };
  if (!request.body) return { status: 400 };
  const reader = request.body.getReader();
  try {
    let bytes = 0;
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let raw = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxContactBytes) {
        void reader.cancel().catch(() => {});
        return { status: 413 };
      }
      raw += decoder.decode(value, { stream: true });
    }
    return { payload: JSON.parse(raw + decoder.decode()) as unknown };
  } catch {
    return { status: 400 };
  } finally {
    reader.releaseLock();
  }
}
