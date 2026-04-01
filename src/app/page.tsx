"use client";

import { useMemo, useState } from "react";

type AnalysisResult = {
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

const MAX_FILE_SIZE_MB = 10;

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const canAnalyze = useMemo(() => {
    if (!file || isLoading) {
      return false;
    }

    return file.size <= MAX_FILE_SIZE_MB * 1024 * 1024;
  }, [file, isLoading]);

  async function handleAnalyze() {
    if (!file) {
      setError("Please select a resume file before starting analysis.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File too large. Please upload up to ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    setError(null);
    setIsLoading(true);
    setAnalysis(null);

    try {
      const body = new FormData();
      body.append("resume", file);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body,
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? "Analysis failed.");
      }

      setAnalysis(payload.data as AnalysisResult);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unexpected error while analyzing your resume.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-8 sm:py-10 lg:py-14">
      <main className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="glass rise-in rounded-3xl p-5 sm:p-8">
          <p className="mb-4 inline-flex rounded-full bg-[rgba(12,139,121,0.14)] px-3 py-1 text-xs font-semibold tracking-[0.18em] text-[var(--primary-strong)] uppercase">
            Resume IQ
          </p>
          <h1 className="text-4xl leading-tight font-semibold text-[var(--foreground)] sm:text-5xl">
            AI Resume Analyzer
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)] sm:text-base">
            Upload your resume and get instant AI analysis: score, strengths,
            weak spots, role-fit signals, and practical upgrades.
          </p>

          <div className="mt-8 rounded-2xl border border-white/65 bg-white/80 p-4 shadow-[0_10px_30px_-25px_rgba(10,58,57,0.6)] sm:p-6">
            <label
              htmlFor="resume-upload"
              className="mb-2 block text-sm font-semibold text-[#1f3639]"
            >
              Resume file
            </label>
            <input
              id="resume-upload"
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={(event) => {
                setError(null);
                setAnalysis(null);
                setFile(event.target.files?.[0] ?? null);
              }}
              className="block w-full cursor-pointer rounded-xl border border-[#d4e6e2] bg-[#f8fcfb] px-3 py-3 text-sm text-[#314447] file:mr-4 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[var(--primary)] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-[var(--primary-strong)]"
            />
            <p className="mt-2 text-xs text-[var(--muted)]">
              Accepted: PDF, DOC, DOCX, TXT. Maximum {MAX_FILE_SIZE_MB} MB.
            </p>
            {file ? (
              <p className="mt-4 rounded-xl bg-[#edf9f6] px-3 py-2 text-xs font-medium text-[#0f5c53]">
                Selected: {file.name}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={!canAnalyze}
            className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--primary-strong)] disabled:cursor-not-allowed disabled:bg-[#94bdb6] sm:w-auto sm:min-w-52"
          >
            {isLoading ? "Analyzing Resume..." : "Analyze with AI"}
          </button>

          {error ? (
            <p className="mt-4 rounded-xl border border-[#efc8c8] bg-[#fff3f3] px-4 py-3 text-sm text-[var(--danger)]">
              {error}
            </p>
          ) : null}
        </section>

        <section className="glass rise-in-delay rounded-3xl p-5 sm:p-8">
          {!analysis ? (
            <div className="flex h-full min-h-72 flex-col items-center justify-center text-center">
              <h2 className="text-2xl font-semibold text-[#1b3437]">
                Your Results Appear Here
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-7 text-[var(--muted)] sm:text-base">
                Upload your resume and trigger analysis to view a complete
                breakdown of quality, impact, and role fit.
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-end justify-between border-b border-[#deebe8] pb-5">
                <div>
                  <p className="text-xs tracking-[0.14em] text-[#547377] uppercase">
                    Overall Score
                  </p>
                  <p className="mt-2 text-5xl font-semibold text-[#123135]">
                    {analysis.overallScore}
                    <span className="text-xl text-[#47676b]">/100</span>
                  </p>
                </div>
                <span className="rounded-full bg-[#e8f7f3] px-4 py-2 text-xs font-semibold text-[#0b5f52]">
                  AI Evaluated
                </span>
              </div>

              <p className="mt-4 text-sm leading-7 text-[#2f4347]">
                {analysis.summary}
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <ResultList title="Strengths" items={analysis.strengths} />
                <ResultList title="Weaknesses" items={analysis.weaknesses} />
                <ResultList
                  title="Suggested Roles"
                  items={analysis.suggestedRoles}
                />
                <ResultList
                  title="Improvements"
                  items={analysis.improvements}
                />
              </div>

              <div className="mt-7 border-t border-[#deebe8] pt-5">
                <h3 className="text-sm font-semibold tracking-[0.08em] text-[#3d5e63] uppercase">
                  Skill Breakdown
                </h3>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <ScoreChip
                    label="Technical"
                    score={analysis.skillBreakdown.technical}
                  />
                  <ScoreChip
                    label="Communication"
                    score={analysis.skillBreakdown.communication}
                  />
                  <ScoreChip
                    label="Impact"
                    score={analysis.skillBreakdown.impact}
                  />
                  <ScoreChip
                    label="Structure"
                    score={analysis.skillBreakdown.structure}
                  />
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function ResultList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl bg-[#f2fbf8] p-4">
      <h3 className="mb-2 text-sm font-semibold text-[#184349]">{title}</h3>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item}
            className="text-xs leading-6 text-[#335257] sm:text-sm"
          >
            • {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ScoreChip({ label, score }: { label: string; score: number }) {
  return (
    <div className="rounded-xl border border-[#d7ebe7] bg-white/75 px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="text-[#3d585d]">{label}</span>
        <span className="text-base font-semibold text-[#18464d]">
          {score}/100
        </span>
      </div>
    </div>
  );
}
