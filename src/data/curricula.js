import { selectDefaultQuizChain } from "../utils/quiz.js";
import { grade5Volume1Curriculum, grade5Volume2Curriculum } from "./grade5Curricula.js";

const PLACEHOLDER_CURRICULA = {
  id: null,
  publisher: "人教版",
  subject: "math",
  grade: null,
  volume: null,
  units: [],
};

const PLACEHOLDER_GRADES = [1, 2, 3, 4, 5, 6];

const AVAILABLE_CURRICULA = {
  "grade5-volume1": {
    status: "available",
  },
  "grade5-volume2": {
    status: "available",
  },
};

for (const grade of PLACEHOLDER_GRADES) {
  AVAILABLE_CURRICULA[`grade${grade}-volume1`] = { status: grade === 5 ? "available" : "reserved" };
  AVAILABLE_CURRICULA[`grade${grade}-volume2`] = { status: grade === 5 ? "available" : "reserved" };
}

const CURRICULUM_KEYS = Object.keys(AVAILABLE_CURRICULA);

export { CURRICULUM_KEYS, AVAILABLE_CURRICULA };

export function isCurriculumAvailable(key) {
  return AVAILABLE_CURRICULA[key]?.status === "available";
}

export function getGradeFromKey(key) {
  const match = key.match(/^grade(\d+)/);
  return match ? parseInt(match[1]) : null;
}

export function getVolumeFromKey(key) {
  return key.includes("volume2") ? "下册" : "上册";
}

export function getCurriculum(key) {
  if (!AVAILABLE_CURRICULA[key]) return null;

  if (key === "grade5-volume1") return grade5Volume1Curriculum;

  if (key === "grade5-volume2") {
    return grade5Volume2Curriculum;
  }

  const grade = getGradeFromKey(key);
  const volume = getVolumeFromKey(key);

  return {
    id: `renjiao-grade${grade}-volume${volume === "上册" ? "1" : "2"}`,
    publisher: "人教版",
    subject: "math",
    grade,
    volume,
    units: [],
  };
}

export async function getCurriculumFull(key) {
  return getCurriculum(key);
}

export async function getLessonPackages(key) {
  const source = await loadCurriculumSource(key);
  const curriculum = getCurriculum(key);
  if (!source?.lessonPackages || !curriculum) return [];
  return source.lessonPackages.filter((lesson) => lesson.curriculumId === curriculum.id);
}

export function getCurriculumInfo(key) {
  return AVAILABLE_CURRICULA[key] || null;
}

async function loadCurriculumSource(key) {
  if (key === "grade5-volume1" || key === "grade5-volume2") {
    return import("./mathCourse.js");
  }

  return null;
}

export async function buildLessonsForCurriculum(key) {
  if (AVAILABLE_CURRICULA[key]?.status !== "available") return [];

  const source = await loadCurriculumSource(key);
  if (!source) return [];

  const targetCurriculum = getCurriculum(key);
  const packages = source.lessonPackages.filter((lesson) => lesson.curriculumId === targetCurriculum?.id);
  if (!targetCurriculum || !packages?.length) return [];

  const packageById = new Map(packages.map((lesson) => [lesson.id, lesson]));
  const allLessons = [];

  for (const unit of targetCurriculum.units) {
    for (const point of unit.knowledgePoints) {
      const lesson = packageById.get(point.lessonPackageId);
      if (!lesson) continue;

      const quizChain = selectDefaultQuizChain(lesson.questionBank);
      const firstQuiz = quizChain[0];

      allLessons.push({
        ...lesson,
        unitId: unit.id,
        sequence: point.sequence,
        knowledgePointId: point.id,
        objective: lesson.objective || point.objective,
        quizChain,
        quiz: firstQuiz
          ? {
              ...firstQuiz,
              question: firstQuiz.prompt,
            }
          : null,
      });
    }
  }

  return allLessons;
}
