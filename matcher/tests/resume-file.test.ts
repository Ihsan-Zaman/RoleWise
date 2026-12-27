import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_TEXT_LENGTH } from "../shared/limits";
import { extractResumeText, MAX_RESUME_FILE_SIZE, validateResumeFile } from "../src/resumeFile";

test("accepts supported file extensions without relying on browser MIME types", () => {
  for (const name of ["resume.PDF", "resume.docx", "resume.txt"]) {
    assert.equal(validateResumeFile(new File(["resume"], name)), null);
  }
});

test("rejects unsupported, empty, and oversized files", () => {
  assert.match(validateResumeFile(new File(["resume"], "resume.rtf")) ?? "", /PDF, DOCX, or TXT/);
  assert.match(validateResumeFile(new File([], "resume.txt")) ?? "", /empty/);
  assert.match(validateResumeFile(new File([new Uint8Array(MAX_RESUME_FILE_SIZE + 1)], "resume.txt")) ?? "", /10 MB/);
});

test("extracts and normalizes text files", async () => {
  const text = await extractResumeText(new File(["  Engineer\r\n\r\n\r\nTypeScript  "], "resume.txt"));
  assert.equal(text, "Engineer\n\nTypeScript");
});

test("reports when extracted text exceeds the analysis limit", async () => {
  const file = new File(["x".repeat(MAX_TEXT_LENGTH + 1)], "resume.txt");
  await assert.rejects(extractResumeText(file), new RegExp(`under ${MAX_TEXT_LENGTH.toLocaleString()} characters`));
});

test("rejects text files without readable content", async () => {
  await assert.rejects(extractResumeText(new File([" \n "], "resume.txt")), /No readable text/);
});
