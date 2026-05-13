import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import FeatureCard from "../components/FeatureCard";
import StatCard from "../components/StatCard";
import {
  getLatestStudyPlan,
  getMaterials,
  getProgress,
  isNotFoundError,
} from "../services/api";

const featureCards = [
  {
    title: "Ask & Explain",
    description: "Ask grounded questions from uploaded material and review the source chunks used.",
    to: "/ask",
    actionLabel: "Open Ask & Explain",
  },
  {
    title: "Generate Quiz",
    description: "Create assignment-level quizzes, submit answers, and review explanations.",
    to: "/quiz",
    actionLabel: "Open Generate Quiz",
  },
  {
    title: "Study Plan",
    description: "Build a practical AI-assisted revision plan from the same material and progress summary.",
    to: "/study-plan",
    actionLabel: "Open Study Plan",
  },
  {
    title: "My Progress",
    description: "Review saved attempts, average score, and simple strong or weak performance notes.",
    to: "/progress",
    actionLabel: "Open My Progress",
  },
];

export default function Dashboard() {
  const [stats, setStats] = useState([
    { label: "Materials Uploaded", value: "00", detail: "Uploaded PDFs and TXT files available for review." },
    { label: "Quizzes Attempted", value: "00", detail: "Quiz submissions will appear here once completed." },
    { label: "Average Score", value: "--", detail: "Average score updates after submitted attempts." },
    { label: "Latest Study Plan", value: "Not yet", detail: "Generate a plan to surface the latest revision indicator." },
  ]);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        const [materialsResponse, progressResponse, latestPlanResponse] = await Promise.all([
          getMaterials(),
          getProgress(),
          getLatestStudyPlan().catch((error) => {
            if (isNotFoundError(error)) {
              return null;
            }
            throw error;
          }),
        ]);

        if (!isMounted) {
          return;
        }

        setStats([
          {
            label: "Materials Uploaded",
            value: String(materialsResponse.length).padStart(2, "0"),
            detail: "Uploaded PDFs and TXT files available for review.",
          },
          {
            label: "Quizzes Attempted",
            value: String(progressResponse.total_quizzes_attempted).padStart(2, "0"),
            detail: "Saved quiz submissions in your assignment demo history.",
          },
          {
            label: "Average Score",
            value:
              progressResponse.total_quizzes_attempted > 0
                ? `${progressResponse.average_score_percentage}%`
                : "--",
            detail: "Average percentage from submitted quiz attempts.",
          },
          {
            label: "Latest Study Plan",
            value: latestPlanResponse ? "Ready" : "Not yet",
            detail: latestPlanResponse
              ? `${latestPlanResponse.material_title} plan saved for quick review.`
              : "Generate a plan to surface the latest revision indicator.",
          },
        ]);
      } catch {
        if (!isMounted) {
          return;
        }

        setStats([
          {
            label: "Materials Uploaded",
            value: "00",
            detail: "Live material data is unavailable. Start the backend to refresh this summary.",
          },
          {
            label: "Quizzes Attempted",
            value: "00",
            detail: "Quiz history will appear here once the dashboard can reach the API.",
          },
          {
            label: "Average Score",
            value: "--",
            detail: "Average score updates after submitted attempts.",
          },
          {
            label: "Latest Study Plan",
            value: "Not yet",
            detail: "Generate a plan to surface the latest revision indicator.",
          },
        ]);
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="page-kicker">Dashboard</p>
          <h1>Welcome back to your study workspace</h1>
          <p className="page-description">
            Review the current study summary, jump into the main flows quickly, and keep the demo
            moving without searching across multiple pages.
          </p>
        </div>
      </div>

      <section className="hero-card card">
        <div>
          <p className="card-label">Smart Study Buddy</p>
          <h2>Assignment-level AI study flow, ready for a stable classroom demo.</h2>
          <p>
            Upload notes, ask grounded questions, generate quizzes, track results, and create a
            short study plan from the same study material.
          </p>
        </div>
        <div className="hero-actions">
          <Link className="button button-primary" to="/materials">
            Upload Materials
          </Link>
          <Link className="button button-secondary" to="/ask">
            Open Ask & Explain
          </Link>
        </div>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="section-heading">
        <div>
          <p className="page-kicker">Feature Areas</p>
          <h2>Core screens for the study journey</h2>
        </div>
      </section>

      <section className="feature-grid">
        {featureCards.map((feature) => (
          <FeatureCard key={feature.title} {...feature} />
        ))}
      </section>
    </section>
  );
}
