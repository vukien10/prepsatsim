import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { join, basename } from "node:path";

// Adjust these paths to match where you ran sat-eqb-downloader
const EQB_DIR = process.env.EQB_DIR ?? "../sat-eqb-downloader/sat_eqb/data";
const JSONL_PATH = join(EQB_DIR, "data.jsonl");
const OUT_DIR = "content/official";
const OUT_IMAGES_DIR = join(OUT_DIR, "images");

mkdirSync(OUT_IMAGES_DIR, { recursive: true });

const DIFFICULTY_MAP: Record<string, "easy" | "medium" | "hard"> = {
  E: "easy",
  M: "medium",
  H: "hard",
  Easy: "easy",
  Medium: "medium",
  Hard: "hard",
};

function stripHtml(html: string): string {
  return (html ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .trim();
}

function extractAndCopyImages(html: string, questionId: string): string[] {
  const imageIds: string[] = [];
  const imgRegex = /<img[^>]+src=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = imgRegex.exec(html ?? "")) !== null) {
    const relSrc = match[1];
    // sat-eqb-downloader stores local images relative to data/ or questions/<id>/
    const candidates = [
      join(EQB_DIR, relSrc),
      join(EQB_DIR, "questions", questionId, basename(relSrc)),
    ];
    const foundPath = candidates.find((p) => existsSync(p));
    if (foundPath) {
      idx += 1;
      const ext = basename(foundPath).split(".").pop() || "png";
      const targetFilename = `${questionId}-${idx}.${ext}`;
      copyFileSync(foundPath, join(OUT_IMAGES_DIR, targetFilename));
      imageIds.push(targetFilename);
    }
  }
  return imageIds;
}

const lines = readFileSync(JSONL_PATH, "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter(Boolean);

const questions: any[] = [];

for (const line of lines) {
  const row = JSON.parse(line);
  const id = String(row.questionId ?? row.uId ?? row.external_id);
  const subject =
    String(row.module ?? row.program ?? "").toLowerCase().includes("math")
      ? "math"
      : "english";

  const rawStimulus = row.stimulus ?? row.body ?? "";
  const rawPrompt = row.stem ?? row.prompt ?? "";
  const images = [
    ...extractAndCopyImages(rawStimulus, id),
    ...extractAndCopyImages(rawPrompt, id),
  ];

  // Build stimulus blocks (text + any copied image references)
  const stimulus: any[] = [];
  const cleanStimulus = stripHtml(rawStimulus);
  if (cleanStimulus) stimulus.push({ type: "text", text: cleanStimulus });
  for (const img of images) {
    stimulus.push({ type: "image", src: img });
  }

  const rawChoices: any[] = row.answerOptions ?? row.choices ?? [];
  const isSpr = rawChoices.length === 0 || row.type === "spr";

  const choices = isSpr
    ? null
    : rawChoices.map((c: any, i: number) => ({
        id: c.id ?? ["A", "B", "C", "D"][i],
        text: stripHtml(c.content ?? c.text ?? ""),
      }));

  // Map answer key (letter for MCQ, array/string for SPR)
  let answer: any = row.correct_answer ?? row.answer;
  if (!isSpr && Array.isArray(answer)) answer = answer[0];

  questions.push({
    id: `eqb-${id}`,
    subject,
    domain: row.primary_class_cd_desc ?? row.domain ?? "General",
    skill: row.skill_desc ?? row.skill ?? "General",
    difficulty: DIFFICULTY_MAP[row.difficulty] ?? "medium",
    type: isSpr ? "spr" : "mcq",
    stimulus,
    prompt: stripHtml(rawPrompt),
    choices,
    answer,
    explanation: stripHtml(row.rationale ?? row.explanation ?? ""),
  });
}

// Group imported questions into practice forms of 27 (English) or 22 (Math) per module
const englishIds = questions.filter((q) => q.subject === "english").map((q) => q.id);
const mathIds = questions.filter((q) => q.subject === "math").map((q) => q.id);

const forms: any[] = [];
for (let i = 0; i + 54 <= englishIds.length; i += 54) {
  const num = Math.floor(i / 54) + 1;
  forms.push({
    id: `eqb-english-${num}`,
    section: "english",
    title: `Official Question Bank — Reading & Writing Set ${num}`,
    description: "Imported from College Board Educator Question Bank.",
    sort: 100 + num,
    listed: true,
    modules: [
      { minutes: 32, questions: englishIds.slice(i, i + 27) },
      { breakMinutes: 10, minutes: 32, questions: englishIds.slice(i + 27, i + 54) },
    ],
  });
}

for (let i = 0; i + 44 <= mathIds.length; i += 44) {
  const num = Math.floor(i / 44) + 1;
  forms.push({
    id: `eqb-math-${num}`,
    section: "math",
    title: `Official Question Bank — Math Set ${num}`,
    description: "Imported from College Board Educator Question Bank.",
    sort: 200 + num,
    listed: true,
    modules: [
      { minutes: 35, questions: mathIds.slice(i, i + 22) },
      { breakMinutes: 10, minutes: 35, questions: mathIds.slice(i + 22, i + 44) },
    ],
  });
}

writeFileSync(join(OUT_DIR, "questions.json"), JSON.stringify(questions, null, 2));
writeFileSync(join(OUT_DIR, "forms.json"), JSON.stringify(forms, null, 2));
console.log(`Mapped ${questions.length} questions and ${forms.length} test forms into ${OUT_DIR}/`);