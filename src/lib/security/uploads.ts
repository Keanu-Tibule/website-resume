const signatures = {
  "image/jpeg": { extension: "jpg", matches: (b: Buffer) => b.subarray(0, 3).equals(Buffer.from([255, 216, 255])) },
  "image/png": { extension: "png", matches: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/webp": { extension: "webp", matches: (b: Buffer) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
  "image/gif": { extension: "gif", matches: (b: Buffer) => ["GIF87a", "GIF89a"].includes(b.toString("ascii", 0, 6)) },
  "application/pdf": { extension: "pdf", matches: (b: Buffer) => /^%PDF-\d\.\d/.test(b.toString("ascii")) },
};

export async function verifyPortfolioUpload(file: File) {
  if (!Object.hasOwn(signatures, file.type)) return null;
  const format = signatures[file.type as keyof typeof signatures];
  const header = Buffer.from(await file.slice(0, 16).arrayBuffer());
  return format.matches(header) ? format.extension : null;
}
