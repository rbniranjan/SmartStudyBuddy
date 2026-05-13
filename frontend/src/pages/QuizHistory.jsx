import { useEffect, useState } from "react";

import { getQuizHistory } from "../services/api";


export default function QuizHistory() {
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    getQuizHistory()
      .then((response) => {
        if (isMounted) {
          setHistory(response.attempts || []);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(error.message || "Failed to load quiz history.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">My Quiz History</p>
        <h1>Submitted quiz attempts</h1>
        <p className="page-description">
          Review your saved quiz attempts with material title, difficulty, score, and percentage.
        </p>
      </div>

      {errorMessage ? <p className="feedback error-text">{errorMessage}</p> : null}

      <section className="content-grid two-column">
        <article className="card">
          <p className="card-label">History List</p>
          <h3>Recent attempts</h3>
          {isLoading ? (
            <p className="detail-summary">Loading quiz history...</p>
          ) : history.length ? (
            <div className="detail-preview-list">
              {history.map((attempt) => (
                <article className="mini-card" key={attempt.attempt_id}>
                  <h4>{attempt.material_title}</h4>
                  <p>
                    Difficulty: {attempt.difficulty || "n/a"} | Score: {attempt.score}/
                    {attempt.total_questions}
                  </p>
                  <p className="result-meta">
                    Percentage: {attempt.percentage}% | Date:{" "}
                    {new Date(attempt.created_at).toLocaleString()}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h4>No submitted quizzes yet</h4>
              <p>Generate and submit one quiz first to populate your history timeline.</p>
            </div>
          )}
        </article>

        <article className="card">
          <p className="card-label">Attempt Summary</p>
          <h3>Quick overview</h3>
          {history.length ? (
            <div className="detail-stack">
              <p className="detail-summary">
                Latest attempt: {history[0].material_title} with {history[0].percentage}%.
              </p>
              <div className="meta-pills">
                <span className="meta-pill">Attempts: {history.length}</span>
                <span className="meta-pill">Latest Difficulty: {history[0].difficulty || "n/a"}</span>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <h4>No attempt summary yet</h4>
              <p>Attempt details will appear here once at least one quiz is submitted.</p>
            </div>
          )}
        </article>
      </section>
    </section>
  );
}
