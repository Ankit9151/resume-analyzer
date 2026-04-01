import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

type AnalysisResponse = {
  overallScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  suggestedRoles: string[];
  improvements: string[];
  skillBreakdown: {
    technical: number;
    communication: number;
    impact: number;
    structure: number;
  };
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY in environment." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const resumeFile = formData.get("resume");

    if (!(resumeFile instanceof File)) {
      return NextResponse.json(
        { error: "Resume file is required." },
        { status: 400 }
      );
    }

    if (resumeFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File exceeds 10 MB limit." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await resumeFile.arrayBuffer());
    const mimeType = resumeFile.type || "application/octet-stream";

    const client = new GoogleGenerativeAI(apiKey);
    const model = client.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `You are an elite resume reviewer. Analyze the uploaded resume and respond ONLY as valid JSON using this exact shape:
{
  "overallScore": number from 0-100,
  "summary": "2-4 sentence concise evaluation",
  "strengths": ["3-6 bullet strings"],
  "weaknesses": ["3-6 bullet strings"],
  "suggestedRoles": ["3-6 job role strings"],
  "improvements": ["4-8 actionable rewrite suggestions"],
  "skillBreakdown": {
    "technical": number from 0-100,
    "communication": number from 0-100,
    "impact": number from 0-100,
    "structure": number from 0-100
  }
}

Scoring rules:
- Reward quantified impact, role relevance, and clear progression.
- Penalize vague claims, poor structure, and weak ATS readability.
- Keep suggestions direct and practical.
- Return JSON only, no markdown and no extra keys.`;

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: buffer.toString("base64"),
                mimeType,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const raw = result.response.text();
    const parsed = safeParseJson(raw);

    if (!parsed) {
      return NextResponse.json(
        { error: "AI returned an invalid response format." },
        { status: 502 }
      );
    }

    const normalized = normalizeAnalysis(parsed);

    return NextResponse.json({ data: normalized });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected error while analyzing the resume.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function safeParseJson(raw: string): unknown | null {
  try {
    return JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) {
      return null;
    }

    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

function normalizeAnalysis(value: unknown): AnalysisResponse {
  const fallback: AnalysisResponse = {
    overallScore: 0,
    summary: "No summary provided.",
    strengths: [],
    weaknesses: [],
    suggestedRoles: [],
    improvements: [],
    skillBreakdown: {
      technical: 0,
      communication: 0,
      impact: 0,
      structure: 0,
    },
  };

  if (!value || typeof value !== "object") {
    return fallback;
  }

  const source = value as Record<string, unknown>;
  const skills =
    source.skillBreakdown && typeof source.skillBreakdown === "object"
      ? (source.skillBreakdown as Record<string, unknown>)
      : {};

  return {
    overallScore: clampScore(source.overallScore),
    summary:
      typeof source.summary === "string" && source.summary.trim().length > 0
        ? source.summary
        : fallback.summary,
    strengths: asStringList(source.strengths),
    weaknesses: asStringList(source.weaknesses),
    suggestedRoles: asStringList(source.suggestedRoles),
    improvements: asStringList(source.improvements),
    skillBreakdown: {
      technical: clampScore(skills.technical),
      communication: clampScore(skills.communication),
      impact: clampScore(skills.impact),
      structure: clampScore(skills.structure),
    },
  };
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function clampScore(value: unknown): number {
  if (typeof value !== "number") {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}
