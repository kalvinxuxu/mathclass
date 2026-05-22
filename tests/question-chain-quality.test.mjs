import test from "node:test";
import assert from "node:assert/strict";
import { selectQuizChain } from "../src/utils/quiz.js";

test("selectQuizChain avoids same valueSignature + structureSignature adjacency", () => {
  const bank = {
    1: [
      { id: "a", prompt: "长3宽4求面积", structureSignature: "rect-area-direct", valueSignature: "3x4", options: ["12","7","1","0"], answerIndex: 0, explanation: "e", retryHint: "r" },
      { id: "b", prompt: "面积12长3求宽", structureSignature: "rect-area-inverse", valueSignature: "3x4", options: ["4","5","3","2"], answerIndex: 0, explanation: "e", retryHint: "r" },
      { id: "c", prompt: "长5宽6求面积", structureSignature: "rect-area-direct", valueSignature: "5x6", options: ["30","11","56","1"], answerIndex: 0, explanation: "e", retryHint: "r" },
    ],
    2: [],
    3: [],
    4: [],
    5: [],
  };

  const chain = selectQuizChain(bank, { maxDifficulty: 1, questionsPerLevel: 3 });
  for (let i = 1; i < chain.length; i += 1) {
    const prev = chain[i - 1];
    const cur = chain[i];
    assert.notEqual(`${prev.valueSignature}|${prev.structureSignature}`, `${cur.valueSignature}|${cur.structureSignature}`);
  }
});