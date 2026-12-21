"use client";

import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { RichQuestion } from "@/lib/flow-question-bank";

interface RichQuizCardProps {
  index: number;
  question: RichQuestion;
  selectedOption: string | undefined;
  reasoning: string;
  submitted: boolean;
  onSelectOption: (option: string) => void;
  onChangeReasoning: (text: string) => void;
  reasoningLabel?: string;
  reasoningPlaceholder?: string;
}

const DIFF_STYLE: Record<RichQuestion["difficulty"], string> = {
  easy: "border-[#27A644]/35 bg-[#27A644]/10 text-[#27A644]",
  medium: "border-[#F0BF00]/35 bg-[#F0BF00]/10 text-[#F0BF00]",
  hard: "border-[#EB5757]/35 bg-[#EB5757]/10 text-[#EB5757]",
};

export function RichQuizCard({
  index,
  question,
  selectedOption,
  reasoning,
  submitted,
  onSelectOption,
  onChangeReasoning,
  reasoningLabel = "Why did you choose this option? (Explain your reasoning)",
  reasoningPlaceholder = "Briefly explain why your selected option fits this scenario and why the others fail...",
}: RichQuizCardProps) {
  const isCorrect = submitted && selectedOption === question.correctAnswer;
  const isWrong = submitted && !isCorrect;

  const cardBorder = isCorrect
    ? "border-[#27A644] bg-[#27A644]/[0.04]"
    : isWrong
    ? "border-[#EB5757] bg-[#EB5757]/[0.04]"
    : "border-[var(--border)] bg-[var(--bg)]";

  return (
    <div className={`relative rounded-[10px] border p-4 transition-colors ${cardBorder}`}>
      {/* Overlaid Tick / Cross Badge after Submit */}
      {submitted && (
        <div
          className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold shadow-sm ${
            isCorrect
              ? "bg-[#27A644] text-white"
              : "bg-[#EB5757] text-white"
          }`}
        >
          {isCorrect ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" /> ✓ Correct
            </>
          ) : (
            <>
              <XCircle className="h-3.5 w-3.5" /> ✕ Incorrect
            </>
          )}
        </div>
      )}

      {/* Question Header + Difficulty */}
      <div className="pr-24">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-[var(--text-faint)]">
            Q{index + 1}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${DIFF_STYLE[question.difficulty]}`}
          >
            {question.difficulty}
          </span>
        </div>
        <p className="text-[13px] font-semibold leading-snug text-[var(--text)]">
          {question.question}
        </p>
      </div>

      {/* Short Explanation of What Is Being Asked */}
      <div className="mt-2.5 flex items-start gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
        <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
        <span>
          <strong className="text-[var(--text-secondary)]">What is being asked:</strong>{" "}
          {question.contextPrompt}
        </span>
      </div>

      {/* Options */}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {question.options.map((opt) => {
          const isPicked = selectedOption === opt;
          const isRightOpt = opt === question.correctAnswer;

          let optStyle =
            "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]";
          if (submitted) {
            if (isRightOpt) {
              optStyle = "border-[#27A644] bg-[#27A644]/15 text-[var(--text)] font-medium";
            } else if (isPicked && !isRightOpt) {
              optStyle = "border-[#EB5757] bg-[#EB5757]/15 text-[#EB5757]";
            }
          } else if (isPicked) {
            optStyle = "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]";
          }

          return (
            <label
              key={opt}
              className={`flex cursor-pointer items-start gap-2 rounded-[6px] border px-3 py-2 text-[12px] transition ${optStyle}`}
            >
              <input
                type="radio"
                name={`q-${question.id}`}
                checked={isPicked}
                disabled={submitted}
                onChange={() => onSelectOption(opt)}
                className="mt-0.5 shrink-0 accent-[var(--accent)]"
              />
              <span className="flex-1 leading-snug">{opt}</span>
              {submitted && isRightOpt && (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#27A644]" />
              )}
              {submitted && isPicked && !isRightOpt && (
                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EB5757]" />
              )}
            </label>
          );
        })}
      </div>

      {/* Reasoning / Query Box */}
      <div className="mt-3">
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
          {reasoningLabel}
        </label>
        <textarea
          rows={2}
          disabled={submitted}
          value={reasoning}
          onChange={(e) => onChangeReasoning(e.target.value)}
          placeholder={reasoningPlaceholder}
          className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--text)] outline-none focus:border-[var(--accent)] disabled:opacity-75"
        />
      </div>

      {/* Post-Submit Detailed Explanation Lines Below the Question Box */}
      {submitted && (
        <div
          className={`mt-3 space-y-1 rounded-[8px] border p-3 text-[12px] ${
            isCorrect
              ? "border-[#27A644]/40 bg-[#27A644]/10 text-[var(--text)]"
              : "border-[#EB5757]/40 bg-[#EB5757]/10 text-[var(--text)]"
          }`}
        >
          {isCorrect ? (
            <p className="font-semibold text-[#27A644]">
              ✓ Correct — Why this answer is right:
            </p>
          ) : (
            <p className="font-semibold text-[#EB5757]">
              ✕ Wrong — Correct Answer: &ldquo;{question.correctAnswer}&rdquo;
            </p>
          )}
          <p className="leading-relaxed text-[var(--text-secondary)]">{question.whyCorrect}</p>
          <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
            Why alternatives fall short: {question.whyOthersFail}
          </p>
        </div>
      )}
    </div>
  );
}
