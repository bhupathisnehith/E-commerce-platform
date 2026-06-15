import { useRef, useState, type FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import type { Diagnosis } from "../types";
import DiagnosisResult from "../components/DiagnosisResult";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Repair() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [appliance, setAppliance] = useState("");
  const [symptom, setSymptom] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageDataUrl(await fileToDataUrl(file));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setDiagnosis(null);
    try {
      const res = await api.post<{ diagnosis: Diagnosis }>("/repair/diagnose", {
        appliance,
        symptom,
        imageDataUrl: imageDataUrl || undefined,
      });
      setDiagnosis(res.diagnosis);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "AI did not return a diagnosis. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-stone-900">Revive — AI repair assistant</h1>
      <p className="mt-2 text-stone-600">
        Describe what's wrong (and optionally add a photo). Our AI will diagnose the
        issue, give you a safe step-by-step repair guide, and estimate the
        environmental impact of fixing instead of replacing.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        <div>
          <label className="block text-sm font-medium text-stone-700">What's broken?</label>
          <input
            required
            value={appliance}
            onChange={(e) => setAppliance(e.target.value)}
            placeholder="e.g. toaster, washing machine, bluetooth speaker"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700">What's happening?</label>
          <textarea
            required
            minLength={3}
            rows={3}
            value={symptom}
            onChange={(e) => setSymptom(e.target.value)}
            placeholder="e.g. it turns on but doesn't heat up, makes a clicking noise"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-loop-500 focus:outline-none focus:ring-1 focus:ring-loop-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700">Photo (optional)</label>
          <div className="mt-1 flex items-center gap-3">
            <label className="flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-stone-300 text-center text-[10px] text-stone-400 hover:border-loop-400">
              {imageDataUrl ? (
                <img src={imageDataUrl} alt="Preview" className="h-full w-full object-cover" />
              ) : (
                <span>Add photo</span>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {imageDataUrl && (
              <button
                type="button"
                onClick={() => {
                  setImageDataUrl(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="text-sm text-stone-400 hover:text-red-500"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-loop-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-loop-700 disabled:opacity-60 sm:w-auto"
        >
          {loading ? "Diagnosing…" : "Diagnose with AI"}
        </button>
      </form>

      {diagnosis && (
        <div className="mt-8">
          <DiagnosisResult diagnosis={diagnosis} />
        </div>
      )}
    </div>
  );
}
