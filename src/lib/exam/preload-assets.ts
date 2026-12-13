import type { Question } from "./types";

const ASSET_TOKEN = /\{\{(?:img|flow):([0-9a-f]+):/gi;
const preloadedIds = new Set<string>();

export function extractQuestionAssetIds(
  questions: Pick<Question, "prompt" | "choices" | "stimulus" | "explanation">[],
  includeExplanations = false
): string[] {
  const ids = new Set<string>();

  for (const q of questions) {
    const texts: string[] = [
      q.prompt ?? "",
      ...(q.choices ?? []),
      ...(q.stimulus ?? []).map((b) => ("text" in b && typeof b.text === "string" ? b.text : "")),
    ];
    if (includeExplanations && q.explanation) {
      texts.push(q.explanation);
    }

    for (const text of texts) {
      for (const m of text.matchAll(ASSET_TOKEN)) {
        if (m[1]) ids.add(m[1]);
      }
    }

    for (const block of q.stimulus ?? []) {
      if (block.type === "image" && "asset" in block && block.asset) {
        ids.add(block.asset);
      }
    }
  }

  return Array.from(ids);
}

/** Pre-warms browser cache using the exact /api/asset/<id> route used by rich-text.tsx */
export function preloadModuleAssets(
  questions: Pick<Question, "prompt" | "choices" | "stimulus" | "explanation">[],
  includeExplanations = false
): void {
  if (typeof window === "undefined") return;

  for (const id of extractQuestionAssetIds(questions, includeExplanations)) {
    if (preloadedIds.has(id)) continue;
    preloadedIds.add(id);

    const img = new window.Image();
    img.decoding = "async";
    img.src = `/api/asset/${id}`;
  }
}