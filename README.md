# Rolewise

Compare your resume with a job description and get a match score, matched and missing keywords, and suggestions for improvement.

**Live demo:** https://rolewise-omega.vercel.app

## Features

- Paste your resume, or import a PDF, DOCX or TXT file (up to 10 MB) by browsing or drag and drop
- Text is extracted from the file in your browser
- Match score from 0 to 100, with matched keywords, missing keywords and suggestions
- The Gemini API key stays on the server

The score is an AI estimate, not a real ATS score.

## Tech stack

React, TypeScript, Vite, a Node.js serverless function, the Gemini API and Vercel. File parsing uses `pdfjs-dist` and `mammoth`.

## How it works

1. The browser extracts text from the uploaded file, or takes the pasted text.
2. The app sends the resume and job description to `POST /api/match`.
3. The server validates the input and calls Gemini with a response schema that asks for JSON.
4. The server checks the shape of the reply and keeps the score between 0 and 100 before returning it.

The prompt also tells the model to treat both texts as data and ignore instructions inside them. This lowers the risk of prompt injection but does not remove it.

## Getting started

You need Node.js 22.12 or later and a Gemini API key from [Google AI Studio](https://aistudio.google.com).

```bash
git clone https://github.com/Ihsan-Zaman/RoleWise.git
cd RoleWise
npm install
```

Create `matcher/.env.local`:

```
GEMINI_API_KEY=your_key_here
# Optional. Defaults to gemini-3.5-flash
# GEMINI_MODEL=
```

Start the app, then open the address it prints:

```bash
npm run dev
```

## Scripts

Run these from the repository root.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app and the local API |
| `npm test` | Runs 8 tests (no API key needed) |
| `npm run typecheck` | Checks TypeScript types |
| `npm run build` | Type-checks and builds for production |

## API

`POST /api/match`

```json
{ "resume": "React, TypeScript, Node.js", "job": "Looking for a React developer" }
```

Each field is required and limited to 8,000 characters.

Example response (values are illustrative):

```json
{
  "score": 72,
  "matchedKeywords": ["React"],
  "missingKeywords": ["Testing"],
  "suggestions": ["Describe a project where you used React."]
}
```

| Status | Meaning |
| --- | --- |
| 400 | Invalid JSON, or a field is empty or too long |
| 429 | Gemini rate limit reached |
| 500 | `GEMINI_API_KEY` is not set |
| 502 | The AI service failed or returned an unusable reply |

## Project structure

```
matcher/
├── api/match.ts        Serverless endpoint
├── shared/limits.ts    Text length limit used by client and server
├── src/
│   ├── App.tsx         Main screen
│   ├── Keywords.tsx    Keyword list component
│   └── resumeFile.ts   File validation and text extraction
├── tests/              API and file import tests
├── vite.config.ts      Also serves the API during local development
└── vercel.json         Build settings
```

## Deploy on Vercel

1. Import the repository in Vercel.
2. Set **Root Directory** to `matcher` and keep the Vite preset.
3. Add `GEMINI_API_KEY` under **Settings > Environment Variables**. Do not prefix it with `VITE_`.
4. Deploy.

## Privacy and limitations

- Files are read in your browser, but the extracted text is sent to Google's Gemini API when you run a comparison. Remove contact details first if you don't want them sent.
- Scanned PDFs need OCR before import, because they contain no selectable text.
- The public endpoint has no rate limiting, so other people can use up the API quota.
