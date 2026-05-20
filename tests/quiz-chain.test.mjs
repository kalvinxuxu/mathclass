import test from "node:test";
import assert from "node:assert/strict";
import { selectQuizChain } from "../src/utils/quiz.js";

const buildQuestion = (difficulty, index, type = "choice") => ({
  id: `q-${difficulty}-${index}`,
  difficulty,
  difficultyLabel: `L${difficulty}`,
  skillTarget: "target",
  misconception: "mis",
  prompt: `Q ${difficulty}-${index}`,
  options: ["A", "B"],
  answerIndex: 0,
  explanation: "ok",
  retryHint: "retry",
  type,
});

test("selectQuizChain builds 12 questions from 4 stars x 3 questions", () => {
  const bank = {
    1: [buildQuestion(1, 1), buildQuestion(1, 2), buildQuestion(1, 3)],
    2: [buildQuestion(2, 1), buildQuestion(2, 2), buildQuestion(2, 3)],
    3: [buildQuestion(3, 1), buildQuestion(3, 2), buildQuestion(3, 3)],
    4: [buildQuestion(4, 1), buildQuestion(4, 2), buildQuestion(4, 3)],
    5: [buildQuestion(5, 1), buildQuestion(5, 2), buildQuestion(5, 3)],
  };

  const chain = selectQuizChain(bank, { maxDifficulty: 4, questionsPerLevel: 3 });
  assert.equal(chain.length, 12);
  assert.deepEqual(chain.slice(0, 3).map((q) => q.difficulty), [1, 1, 1]);
  assert.deepEqual(chain.slice(9, 12).map((q) => q.difficulty), [4, 4, 4]);
});

test("selectQuizChain respects step numbering", () => {
  const bank = {
    1: [buildQuestion(1, 1), buildQuestion(1, 2), buildQuestion(1, 3)],
    2: [buildQuestion(2, 1), buildQuestion(2, 2), buildQuestion(2, 3)],
  };

  const chain = selectQuizChain(bank, { maxDifficulty: 2, questionsPerLevel: 3 });
  assert.equal(chain.length, 6);
  assert.deepEqual(chain.map((q) => q.step), [1, 2, 3, 4, 5, 6]);
});

test("selectQuizChain handles missing difficulty levels gracefully", () => {
  const bank = {
    1: [buildQuestion(1, 1), buildQuestion(1, 2), buildQuestion(1, 3)],
    3: [buildQuestion(3, 1), buildQuestion(3, 2), buildQuestion(3, 3)],
  };

  const chain = selectQuizChain(bank, { maxDifficulty: 3, questionsPerLevel: 3 });
  assert.equal(chain.length, 6);
});

test("selectQuizChain preserves fill-blank and connection metadata", () => {
  const bank = {
    1: [
      {
        ...buildQuestion(1, 1, "fill-blank"),
        type: "fill-blank",
        interaction: { templateKey: "fill-blank", items: ["底", "高"], correctAnswer: ["6", "4"] },
        correctAnswer: ["6", "4"],
      },
      buildQuestion(1, 2),
      buildQuestion(1, 3),
    ],
    2: [buildQuestion(2, 1), buildQuestion(2, 2), buildQuestion(2, 3)],
    3: [buildQuestion(3, 1), buildQuestion(3, 2), buildQuestion(3, 3)],
    4: [
      {
        ...buildQuestion(4, 1, "connection"),
        type: "connection",
        interaction: {
          templateKey: "connection",
          leftItems: ["底", "高"],
          rightItems: ["base", "height"],
          correctAnswer: [[0, 0], [1, 1]],
        },
      },
      buildQuestion(4, 2),
      buildQuestion(4, 3),
    ],
    5: [buildQuestion(5, 1), buildQuestion(5, 2), buildQuestion(5, 3)],
  };

  const chain = selectQuizChain(bank, { maxDifficulty: 4, questionsPerLevel: 3 });
  assert.equal(chain[0].type, "fill-blank");
  assert.equal(chain[9].type, "connection");
});