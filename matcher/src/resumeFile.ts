import { MAX_TEXT_LENGTH } from "../shared/limits";

export const MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024;

const supportedExtensions = [".pdf", ".docx", ".txt"] as const;
type ResumeFileExtension = (typeof supportedExtensions)[number];

class ResumeTextLimitError extends Error {}

export function validateResumeFile(file: File): string | null {
  if (file.size === 0) return "That file is empty. Choose a different resume.";
  if (file.size > MAX_RESUME_FILE_SIZE) return "Choose a file smaller than 10 MB.";

  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  if (!supportedExtensions.includes(extension as ResumeFileExtension)) {
    return "Choose a PDF, DOCX, or TXT file.";
  }

  return null;
}

function normalizeText(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractPdfText(file: File): Promise<string> {
  const [{ getDocument, GlobalWorkerOptions }, { default: workerUrl }] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);

  GlobalWorkerOptions.workerSrc = workerUrl;
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    let length = 0;

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      pages.push(pageText);
      length += pageText.length;
      if (length > MAX_TEXT_LENGTH) {
        throw new ResumeTextLimitError(`Keep your resume under ${MAX_TEXT_LENGTH.toLocaleString()} characters.`);
      }
    }

    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}

async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value;
}

export async function extractResumeText(file: File): Promise<string> {
  const validationError = validateResumeFile(file);
  if (validationError) throw new Error(validationError);

  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  let extractedText: string;

  try {
    if (extension === ".pdf") {
      extractedText = await extractPdfText(file);
    } else if (extension === ".docx") {
      extractedText = await extractDocxText(file);
    } else {
      extractedText = new TextDecoder().decode(await file.arrayBuffer());
    }
  } catch (error) {
    if (error instanceof ResumeTextLimitError) throw error;
    throw new Error("We couldn't read that file. Check that it is a valid, unprotected document.");
  }

  const text = normalizeText(extractedText);
  if (!text) {
    throw new Error(extension === ".pdf"
      ? "No selectable text was found. Scanned PDFs need OCR before they can be used."
      : "No readable text was found in that file.");
  }
  if (text.length > MAX_TEXT_LENGTH) {
    throw new ResumeTextLimitError(`Keep your resume under ${MAX_TEXT_LENGTH.toLocaleString()} characters.`);
  }

  return text;
}
