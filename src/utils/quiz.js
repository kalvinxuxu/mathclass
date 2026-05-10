export function evaluateQuizSelection(question, selectedIndex) {
  const validSelection =
    Number.isInteger(selectedIndex) &&
    selectedIndex >= 0 &&
    selectedIndex < question.options.length;

  if (!validSelection) {
    return {
      correct: false,
      selectedIndex: null,
      expectedIndex: question.answerIndex,
      selectedText: "",
      expectedText: question.options[question.answerIndex],
      feedback: "先选择一个答案，再提交。",
    };
  }

  const correct = selectedIndex === question.answerIndex;
  return {
    correct,
    selectedIndex,
    expectedIndex: question.answerIndex,
    selectedText: question.options[selectedIndex],
    expectedText: question.options[question.answerIndex],
    feedback: correct ? question.explanation : question.retryHint,
  };
}
