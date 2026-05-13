import { useEffect, useMemo, useState } from "react";

import StatCard from "../components/StatCard";
import { getProgress } from "../services/api";


export default function MyProgress() {
  const [progress, setProgress] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    getProgress()
      .then((response) => {
        if (isMounted) {
          setProgress(response);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setErrorMessage(error.message || "Failed to load progress.");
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

  const progressStats = useMemo(() => {
    if (!progress) {
      return [
        { label: "Quizzes Attempted", value: "0", detail: "No progress data yet." },
        { label: "Average Score", value: "0%", detail: "Average score appears after submissions." },
        { label: "Best Score", value: "0%", detail: "Best score appears after submissions." },
        { label: "Recent Activity", value: "0", detail: "Recent attempts count appears here." },
      ];
    }

    return [
      {
        label: "Quizzes Attempted",
        value: String(progress.total_quizzes_attempted),
        detail: "Saved submissions so far.",
      },
      {
        label: "Average Score",
        value: `${progress.average_score_percentage}%`,
        detail: "Average percentage across attempts.",
      },
      {
        label: "Best Score",
        value: `${progress.best_score_percentage}%`,
        detail: "Highest recorded percentage.",
      },
      {
        label: "Recent Activity",
        value: String(progress.recent_attempts.length),
        detail: "Recent attempts tracked in the progress feed.",
      },
    ];
  }, [progress]);

  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">My Progress</p>
        <h1>Assignment-level performance overview</h1>
        <p className="page-description">
          View your quiz attempt totals, score summary, and simple strong/weak notes from recent
          submissions.
        </p>
      </div>

      {errorMessage ? <p className="feedback error-text">{errorMessage}</p> : null}

      <section className="stats-grid">
        {progressStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="content-grid two-column">
        <article className="card">
          <p className="card-label">Recent Activity</p>
          <h3>Latest quiz attempts</h3>
          {isLoading ? (
            <p className="detail-summary">Loading progress...</p>
          ) : progress?.recent_attempts?.length ? (
            <div className="detail-preview-list">
              {progress.recent_attempts.map((attempt) => (
                <article className="mini-card" key={attempt.attempt_id}>
                  <h4>{attempt.material_title}</h4>
                  <p>
                    Score: {attempt.score}/{attempt.total_questions} | Percentage: {attempt.percentage}%
                  </p>
                  <p className="result-meta">
                    Difficulty: {attempt.difficulty || "n/a"} | Date:{" "}
                    {new Date(attempt.created_at).toLocaleString()}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h4>No recent activity yet</h4>
              <p>Generate and submit a quiz to start tracking progress.</p>
            </div>
          )}
        </article>

        <article className="card">
          <p className="card-label">Learning Notes</p>
          <h3>Simple performance notes</h3>
          {progress ? (
            <div className="detail-stack">
              <article className="mini-card">
                <h4>Strong Note</h4>
                <p>{progress.strong_note}</p>
              </article>
              <article className="mini-card">
                <h4>Weak Note</h4>
                <p>{progress.weak_note}</p>
              </article>
            </div>
          ) : (
            <div className="empty-state">
              <h4>No progress notes yet</h4>
              <p>Progress notes will appear here after quiz submissions.</p>
            </div>
          )}
        </article>
      </section>
    </section>
  );
}
