import { useEffect, useState } from "react";

import { getQuizAttemptDetail, getQuizHistory } from "../services/api";

const optionKeys = ["A", "B", "C", "D"];

export default function QuizHistory() {
  const [history, setHistory] = useState([]);
  const [selectedAttemptId, setSelectedAttemptId] = useState(null);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    let isMounted = true;

    getQuizHistory()
      .then((response) => {
        if (!isMounted) {
          return;
        }

        const attempts = response.attempts || [];
        setHistory(attempts);

        if (attempts.length) {
          setSelectedAttemptId(attempts[0].attempt_id);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setHistoryError(error.message || "Failed to load quiz history.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingHistory(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedAttemptId) {
      setSelectedAttempt(null);
      return;
    }

    let isMounted = true;
    setIsLoadingDetail(true);
    setDetailError("");

    getQuizAttemptDetail(selectedAttemptId)
      .then((response) => {
        if (isMounted) {
          setSelectedAttempt(response);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setSelectedAttempt(null);
          setDetailError(error.message || "Failed to load attempt details.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingDetail(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedAttemptId]);

  function renderOption(question, key) {
    const optionText = question[`option_${key.toLowerCase()}`];
    const isSelected = question.selected_option === key;
    const isCorrect = question.correct_option === key;
    const stateClass = isCorrect
      ? "is-correct"
      : isSelected && !question.is_correct
        ? "is-incorrect"
        : "";

    return (
      <div className={`quiz-option quiz-option-static ${stateClass}`.trim()} key={key}>
        <span>
          <strong>{key}.</strong> {optionText}
        </span>
        <div className="option-badges">
          {isSelected ? <span className="meta-pill">Your answer</span> : null}
          {isCorrect ? <span className="meta-pill">Correct answer</span> : null}
        </div>
      </div>
    );
  }

  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">My Quiz History</p>
        <h1>Submitted quiz attempts</h1>
        <p className="page-description">
          Review recent quiz attempts, then select one to inspect every question, submitted answer,
          and explanation on the same screen.
        </p>
      </div>

      {historyError ? <p className="feedback error-text">{historyError}</p> : null}

      <section className="card">
        <p className="card-label">Recent Attempts</p>
        <h3>Attempt list</h3>
        {isLoadingHistory ? (
          <p className="detail-summary">Loading quiz history...</p>
        ) : history.length ? (
          <div className="attempt-list-scroll detail-preview-list">
            {history.map((attempt) => {
              const isSelected = selectedAttemptId === attempt.attempt_id;
              return (
                <button
                  className={`mini-card attempt-card ${isSelected ? "is-selected" : ""}`.trim()}
                  key={attempt.attempt_id}
                  onClick={() => setSelectedAttemptId(attempt.attempt_id)}
                  type="button"
                >
                  <div className="materials-header">
                    <h4>{attempt.material_title}</h4>
                    <span className="meta-pill">{attempt.percentage}%</span>
                  </div>
                  <p>
                    Difficulty: {attempt.difficulty || "n/a"} | Score: {attempt.score}/
                    {attempt.total_questions}
                  </p>
                  <p className="result-meta">{new Date(attempt.created_at).toLocaleString()}</p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <h4>No submitted quizzes yet</h4>
            <p>Generate and submit one quiz first to populate your history timeline.</p>
          </div>
        )}
      </section>

      <section className="card">
        <p className="card-label">Selected Attempt</p>
        <h3>Answer review</h3>

        {history.length === 0 && !isLoadingHistory ? (
          <div className="empty-state">
            <h4>No attempt selected</h4>
            <p>Submit a quiz first, then select an attempt to review answers.</p>
          </div>
        ) : null}

        {history.length > 0 && !selectedAttemptId ? (
          <div className="empty-state">
            <h4>Select an attempt</h4>
            <p>Select an attempt to review answers.</p>
          </div>
        ) : null}

        {isLoadingDetail ? <p className="detail-summary">Loading selected attempt...</p> : null}
        {detailError ? <p className="feedback error-text">{detailError}</p> : null}

        {selectedAttempt && !isLoadingDetail ? (
          <div className="detail-stack">
            <article className="mini-card">
              <h4>{selectedAttempt.material_title}</h4>
              <div className="meta-pills">
                <span className="meta-pill">Score: {selectedAttempt.score}/{selectedAttempt.total_questions}</span>
                <span className="meta-pill">Percentage: {selectedAttempt.percentage}%</span>
                <span className="meta-pill">Difficulty: {selectedAttempt.difficulty || "n/a"}</span>
              </div>
              <p className="result-meta">Submitted: {new Date(selectedAttempt.created_at).toLocaleString()}</p>
            </article>

            <div className="detail-preview-list">
              {selectedAttempt.questions.map((question, index) => (
                <article className="mini-card" key={question.question_id}>
                  <div className="materials-header attempt-question-header">
                    <h4>
                      Q{index + 1}. {question.question_text}
                    </h4>
                    <span className={`result-badge ${question.is_correct ? "is-correct" : "is-incorrect"}`}>
                      {question.is_correct ? "Correct" : "Incorrect"}
                    </span>
                  </div>

                  <div className="quiz-option-list">
                    {optionKeys.map((key) => renderOption(question, key))}
                  </div>

                  <div className="detail-stack">
                    <p className="result-meta">
                      Your answer: {question.selected_option} | Correct answer: {question.correct_option}
                    </p>
                    <p className="detail-summary">{question.explanation || "Explanation unavailable."}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </section>
  );
}
