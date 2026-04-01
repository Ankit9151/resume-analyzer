# AI Resume Analyzer (Next.js + Gemini 2.5 Flash)

A clean and modern resume analyzer web app built with Next.js App Router and the Gemini API.

## Features

- No authentication required
- Upload resume files (`.pdf`, `.doc`, `.docx`, `.txt`)
- AI analysis with `gemini-2.5-flash`
- Structured output with:
  - Overall score
  - Summary
  - Strengths and weaknesses
  - Suggested roles
  - Actionable improvements
  - Skill breakdown scores

## Setup

1. Install dependencies

```bash
npm install
```

2. Add your Gemini API key

Create `.env.local` and add:

```bash
GEMINI_API_KEY=your_actual_key_here
```

3. Start development server

```bash
npm run dev
```

Open `http://localhost:3000`.

## API Route

- Endpoint: `POST /api/analyze`
- Form field: `resume`
- Max file size: 10 MB

The backend sends the uploaded file directly to Gemini and returns normalized JSON for stable frontend rendering.

## Notes

- Keep your API key server-side only.
- This project already includes `.env.example` for reference.
- Production build has been verified successfully.
