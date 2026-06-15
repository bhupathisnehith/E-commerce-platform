import type { Diagnosis } from "../types";

const SAFETY_STYLES: Record<Diagnosis["safetyLevel"], string> = {
  safe: "bg-green-100 text-green-800",
  caution: "bg-amber-100 text-amber-800",
  call_a_pro: "bg-red-100 text-red-800",
};

const SAFETY_LABELS: Record<Diagnosis["safetyLevel"], string> = {
  safe: "Safe to DIY",
  caution: "Proceed with caution",
  call_a_pro: "Call a professional",
};

export default function DiagnosisResult({ diagnosis }: { diagnosis: Diagnosis }) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-stone-400">
              Identified item
            </p>
            <h3 className="font-display text-xl font-bold text-stone-800">
              {diagnosis.identifiedItem}
            </h3>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${SAFETY_STYLES[diagnosis.safetyLevel]}`}
          >
            {SAFETY_LABELS[diagnosis.safetyLevel]}
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-stone-400">
              Likely cause
            </p>
            <p className="mt-1 text-sm text-stone-700">{diagnosis.likelyCause}</p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <Stat label="Confidence" value={`${diagnosis.confidence}%`} />
            <Stat label="Repairable" value={`${diagnosis.repairabilityScore}%`} />
            <Stat label="Difficulty" value={diagnosis.difficulty} />
          </div>
        </div>

        {diagnosis.alternativeCauses.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-400">
              Other possible causes
            </p>
            <ul className="mt-1 list-inside list-disc text-sm text-stone-600">
              {diagnosis.alternativeCauses.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        )}

        {diagnosis.safetyNotes.length > 0 && (
          <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            <p className="font-semibold">Safety notes</p>
            <ul className="mt-1 list-inside list-disc">
              {diagnosis.safetyNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5">
        <h4 className="font-display text-lg font-bold text-stone-800">Repair guide</h4>
        <p className="mt-1 text-sm text-stone-500">
          Estimated time: ~{diagnosis.estimatedMinutes} minutes
        </p>

        {diagnosis.toolsNeeded.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-400">
              Tools needed
            </p>
            <p className="mt-1 text-sm text-stone-700">{diagnosis.toolsNeeded.join(", ")}</p>
          </div>
        )}

        {diagnosis.partsNeeded.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-400">
              Parts needed
            </p>
            <ul className="mt-1 space-y-1 text-sm text-stone-700">
              {diagnosis.partsNeeded.map((part, i) => (
                <li key={i} className="flex justify-between">
                  <span>{part.name}</span>
                  <span className="text-stone-500">~${part.approxCostUsd.toFixed(0)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <ol className="mt-4 space-y-3">
          {diagnosis.steps.map((step, i) => (
            <li key={i} className="rounded-xl border border-stone-100 p-3">
              <p className="text-sm font-semibold text-stone-800">
                {i + 1}. {step.title}
              </p>
              <p className="mt-1 text-sm text-stone-600">{step.detail}</p>
              {step.warning && (
                <p className="mt-1 text-xs font-medium text-amber-700">⚠ {step.warning}</p>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-2xl border border-loop-200 bg-loop-50 p-5">
        <h4 className="font-display text-lg font-bold text-loop-800">Your impact if repaired</h4>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
          <Stat label="CO₂ saved" value={`${diagnosis.impact.co2SavedKg.toFixed(1)} kg`} />
          <Stat label="E-waste avoided" value={`${diagnosis.impact.eWasteSavedKg.toFixed(1)} kg`} />
          <Stat label="Money saved" value={`$${diagnosis.impact.moneySavedUsd.toFixed(0)}`} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-stone-50 p-2">
      <p className="text-sm font-bold text-stone-800">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-stone-400">{label}</p>
    </div>
  );
}
