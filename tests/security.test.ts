import assert from "node:assert/strict";
import { test } from "node:test";

import { contactLimits, maxContactBytes, parseContactInput, readContactBody } from "../src/lib/security/contact-input.ts";
import { verifyPortfolioUpload } from "../src/lib/security/uploads.ts";

const fields = { name: " Test ", email: "test@example.com", subject: "Project", message: "This is a valid test message." };

test("validates and normalizes contact fields", () => {
  assert.deepEqual(parseContactInput(fields), { ...fields, name: "Test" });
  for (const patch of [{ email: "a@" }, { message: "short" }, { subject: "Two\nlines" }, { name: 2 }, { message: "x".repeat(contactLimits.message + 1) }]) {
    assert.equal(parseContactInput({ ...fields, ...patch }), null);
  }
});

test("rejects oversized streams, malformed JSON, and incorrect content types", async () => {
  const headers = { "content-type": "application/json" };
  const url = "https://example.test";
  assert.deepEqual(await readContactBody(new Request(url, { method: "POST", headers, body: JSON.stringify(fields) })), { payload: fields });
  assert.deepEqual(await readContactBody(new Request(url, { method: "POST", headers, body: "x".repeat(maxContactBytes + 1) })), { status: 413 });
  assert.deepEqual(await readContactBody(new Request(url, { method: "POST", headers, body: "{" })), { status: 400 });
  assert.deepEqual(await readContactBody(new Request(url, { method: "POST", body: "{}" })), { status: 415 });
});

test("requires file signature and declared type to agree", async () => {
  assert.equal(await verifyPortfolioUpload(new File(["%PDF-1.7"], "document.txt", { type: "application/pdf" })), "pdf");
  assert.equal(await verifyPortfolioUpload(new File(["%PDF-1.7"], "picture.png", { type: "image/png" })), null);
  assert.equal(await verifyPortfolioUpload(new File(["GIF89a"], "picture.gif", { type: "image/gif" })), "gif");
  assert.equal(await verifyPortfolioUpload(new File(["not a document"], "resume.pdf", { type: "application/pdf" })), null);
});
