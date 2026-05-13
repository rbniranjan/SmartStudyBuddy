import { useEffect, useMemo, useState } from "react";

import { generateQuiz, getMaterials, submitQuiz } from "../services/api";


const difficultyOptions = ["easy", "medium", "hard"];

export default function GenerateQuiz() {
  const [materials, setMaterials] = useState([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [difficulty, setDifficulty] = useState("easy");
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [quiz, setQuiz] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submissionResult, setSubmissionResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    getMaterials()
      .then((response) => {
        if (!isMounted) {
          return;
        }

        setMaterials(response);
        if (response.length > 0) {
          setSelectedMaterialId(String(response[0].id));
        }
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(error.message || "Failed to load study materials.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsBootstrapping(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedMaterial = useMemo(
    () => materials.find((material) => String(material.id) === selectedMaterialId) || null,
    [materials, selectedMaterialId],
  );

  async function handleGenerate(event) {
    event.preventDefault();

    if (!selectedMaterialId) {
      setErrorMessage("Select a study material before generating a quiz.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    setSubmissionResult(null);

    try {
      const response = await generateQuiz(Number(selectedMaterialId), difficulty, Number(totalQuestions));
      setQuiz(response);
      setSelectedAnswers({});
    } catch (error) {
      setErrorMessage(error.message || "Failed to generate quiz.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmitQuiz() {
    if (!quiz) {
      return;
    }

    const answers = quiz.questions.map((question) => ({
      question_id: question.id,
      selected_option: selectedAnswers[question.id] || "",
    }));

    if (answers.some((item) => !item.selected_option)) {
      setErrorMessage("Select one answer for every question before submitting.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await submitQuiz(quiz.id, answers);
      setSubmissionResult(response);
    } catch (error) {
      setErrorMessage(error.message || "Failed to submit quiz.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSelectOption(questionId, option) {
    if (submissionResult) {
      return;
    }

    setSelectedAnswers((current) => ({
      ...current,
      [questionId]: option,
    }));
  }

  function getQuestionResult(questionId) {
    return submissionResult?.results?.find((item) => item.question_id === questionId) || null;
  }

  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">Generate Quiz</p>
        <h1>Create and submit an MCQ quiz from your uploaded material</h1>
        <p className="page-description">
          Choose a material, generate assignment-level questions, answer them, and review the score
          with short explanations.
        </p>
      </div>

      {errorMessage ? <p className="feedback error-text">{errorMessage}</p> : null}

      <section className="content-grid two-column">
        <article className="card">
          <p className="card-label">Quiz Controls</p>
          <h3>Set material and quiz options</h3>
          <form className="stack-form" onSubmit={handleGenerate}>
            <div className="field-group">
              <label className="field-label" htmlFor="quiz-material">
                Study material
              </label>
              <select
                id="quiz-material"
                className="text-input"
                value={selectedMaterialId}
                onChange={(event) => setSelectedMaterialId(event.target.value)}
                disabled={isBootstrapping || materials.length === 0}
              >
                {materials.length === 0 ? (
                  <option value="">No materials uploaded yet</option>
                ) : (
                  materials.map((material) => (
                    <option key={material.id} value={material.id}>
                      {material.title} ({material.file_type.toUpperCase()})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="quiz-difficulty">
                Difficulty
              </label>
              <select
                id="quiz-difficulty"
                className="text-input"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
              >
                {difficultyOptions.map((option) => (
                  <option key={option} value={option}>
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="quiz-count">
                Number of questions
              </label>
              <select
                id="quiz-count"
                className="text-input"
                value={totalQuestions}
                onChange={(event) => setTotalQuestions(Number(event.target.value))}
              >
                {[3, 5, 7, 10].map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </div>

            <div className="action-row">
              <button className="button button-primary" type="submit" disabled={isLoading || !materials.length}>
                {isLoading ? "Generating..." : "Generate Quiz"}
              </button>
              {selectedMaterial ? <span className="meta-pill">Using: {selectedMaterial.title}</span> : null}
            </div>

            {!materials.length && !isBootstrapping ? (
              <div className="empty-state compact-empty-state">
                <h4>No materials ready</h4>
                <p>Upload a material first so the quiz generator has something to work from.</p>
              </div>
            ) : null}
          </form>
        </article>

        <article className="card">
          <p className="card-label">Quiz Summary</p>
          <h3>Current quiz status</h3>
          {quiz ? (
            <div className="detail-stack">
              <p className="detail-summary">
                {quiz.title} with {quiz.question_count} questions at {quiz.difficulty} difficulty.
              </p>
              <div className="meta-pills">
                <span className="meta-pill">Quiz ID: {quiz.id}</span>
                <span className="meta-pill">Model: {quiz.generated_by_model || "n/a"}</span>
              </div>
              {submissionResult ? (
                <div className="mini-card">
                  <h4>Result Summary</h4>
                  <p>
                    Score: {submissionResult.score}/{submissionResult.total_questions}
                  </p>
                  <p>Percentage: {submissionResult.percentage}%</p>
                </div>
              ) : (
                <button
                  className="button button-primary"
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Submitting..." : "Submit Quiz"}
                </button>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <h4>No quiz generated yet</h4>
              <p>Generate a quiz to answer the questions and review your score.</p>
            </div>
          )}
        </article>
      </section>

      <section className="card">
        <p className="card-label">Quiz Preview</p>
        <h3>Question cards</h3>
        {quiz?.questions?.length ? (
          <div className="detail-preview-list">
            {quiz.questions.map((question, index) => {
              const result = getQuestionResult(question.id);
              return (
                <article className="mini-card" key={question.id}>
                  <h4>
                    Q{index + 1}. {question.question_text}
                  </h4>
                  <div className="quiz-option-list">
                    {[
                      { key: "A", text: question.option_a },
                      { key: "B", text: question.option_b },
                      { key: "C", text: question.option_c },
                      { key: "D", text: question.option_d },
                    ].map((option) => (
                      <label className="quiz-option" key={option.key}>
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          checked={selectedAnswers[question.id] === option.key}
                          onChange={() => handleSelectOption(question.id, option.key)}
                          disabled={Boolean(submissionResult)}
                        />
                        <span>
                          <strong>{option.key}.</strong> {option.text}
                        </span>
                      </label>
                    ))}
                  </div>

                  {result ? (
                    <div className="detail-stack">
                      <p className="result-meta">
                        Your answer: {result.selected_option} | Correct answer: {result.correct_option} |{" "}
                        {result.is_correct ? "Correct" : "Incorrect"}
                      </p>
                      <p className="detail-summary">{result.explanation || "Explanation unavailable."}</p>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <h4>No question cards yet</h4>
            <p>Generated questions will appear here after you create a quiz.</p>
          </div>
        )}
      </section>
    </section>
  );
}
