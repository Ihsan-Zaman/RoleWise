# Rolewise

Compares a resume with a job description and returns a match score, matched and missing keywords, and suggestions. Resumes can be pasted or imported from PDF, DOCX, and TXT files.

**Stack:** React, TypeScript, Vite, a Node.js serverless function, Gemini API.

## Run locally
Needs Node.js (current LTS version).

1. `npm install`
2. Copy `.env.example` to `.env.local` and paste your key from https://aistudio.google.com
3. `npm run dev` and open the address it prints.

Resume files are extracted locally in the browser. Files must be under 10 MB and contain selectable text; scanned PDFs require OCR first. The extracted resume and job description are sent to Gemini only when you choose **Check match**. Each text field supports up to 8,000 characters.

`npm test` runs the API tests (no key needed). `npm run build` type-checks and builds.

## Deploy on Vercel
1. Push the repository root (`resume-job-matcher`) to GitHub. Do not commit `.env.local`.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Set **Root Directory** to `matcher` and keep the Vite framework preset. The build command and output directory are configured in `vercel.json`.
4. In **Settings > Environment Variables**, add `GEMINI_API_KEY` for Production (and Preview if needed). Use the key value from your Gemini provider; do not prefix it with `VITE_`.
5. Deploy or redeploy the project.

To use a different model, optionally add `GEMINI_MODEL`.

## Limits
The endpoint is public and has no rate limiting, so others can use up your free quota.
The score is an AI estimate, not a real ATS score.

## How it works (learn this before interviews)
1. `src/App.tsx` keeps the two texts in React state and sends a POST request with a JSON body.
2. `api/match.ts` validates the input, then calls Gemini with the key kept on the server.
3. A response schema asks Gemini for JSON; the server still checks the shape before trusting it.
4. Errors return HTTP status codes: 400 bad input, 429 rate limit, 502 AI failure.
5. `src/Keywords.tsx` is a reusable component that receives props.
