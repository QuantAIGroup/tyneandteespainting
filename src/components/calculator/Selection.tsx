/**
 * Shared "selected" look for the calculator, so a customer can see at a glance
 * what they've chosen:
 *   selected   – light blue background, thick royal-blue border, ✓ SELECTED badge
 *   unselected – white background, thin grey border, no badge
 */
import { Check } from "lucide-react";
import type { ReactNode } from "react";

export const SELECTED_CARD = "bg-brand-50 ring-2 ring-brand-600 shadow-md shadow-brand-600/10";
export const UNSELECTED_CARD = "bg-white ring-1 ring-ink-900/12";

/** The ✓ SELECTED label. `count` shows how many of the same service were added (e.g. two bedrooms). */
export function SelectedBadge({ count, className = "" }: { count?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-white ${className}`}>
      <Check className="size-3.5" strokeWidth={3} aria-hidden />
      Selected{count && count > 1 ? ` × ${count}` : ""}
    </span>
  );
}

/**
 * A set of radio options shown as cards (one choice). Keyboard and screen
 * readers treat it as an ordinary radio group.
 */
export function ChoiceCards<T extends string>({
  name,
  legend,
  hint,
  options,
  value,
  onChange,
  error,
}: {
  name: string;
  legend: string;
  hint?: ReactNode;
  options: { value: T; title: string; text?: string }[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
}) {
  const errorId = `${name}-error`;
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-[15px] font-semibold text-ink-950">
        {legend} <span className="text-red-700" aria-hidden>*</span>
      </legend>
      {hint && <p className="mt-1 text-sm text-ink-600">{hint}</p>}
      <div className="mt-3 grid gap-3">
        {options.map((o) => {
          const selected = value === o.value;
          return (
            <label
              key={o.value}
              className={`relative flex cursor-pointer items-start gap-3 rounded-xl p-4 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600 ${
                selected ? SELECTED_CARD : `${UNSELECTED_CARD} hover:bg-grey-50 hover:ring-brand-600`
              }`}
            >
              <input type="radio" name={name} value={o.value} checked={selected} onChange={() => onChange(o.value)} className="sr-only" />
              <span
                aria-hidden
                className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${selected ? "border-brand-600 bg-brand-600 text-white" : "border-ink-900/30 bg-white"}`}
              >
                {selected && <Check className="size-3" strokeWidth={4} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink-950">{o.title}</span>
                {o.text && <span className="mt-0.5 block text-sm text-ink-700">{o.text}</span>}
                {/* Phones: badge under the text so the wording keeps its full width */}
                {selected && <SelectedBadge className="mt-2 sm:hidden" />}
              </span>
              {selected && <SelectedBadge className="hidden shrink-0 sm:inline-flex" />}
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
