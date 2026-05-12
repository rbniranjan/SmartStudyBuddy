import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import FeatureCard from "../components/FeatureCard";
import StatCard from "../components/StatCard";
import { getHealthStatus } from "../services/api";

const stats = [
  { label: "Materials Uploaded", value: "00", detail: "Upload flow will land in Phase 3." },
  { label: "Quizzes Completed", value: "00", detail: "Quiz generation starts in Phase 6." },
  { label: "Average Score", value: "--", detail: "Progress data appears after quiz submissions." },
  { label: "Study Streak", value: "0 days", detail: "Simple streak tracking will be added later." },
];

const features = [
  {
    title: "Ask & Explain",
    description: "Question box and answer canvas are prepared for the future RAG flow.",
    to: "/ask",
    actionLabel: "Open Ask & Explain",
  },
  {
    title: "Generate Quiz",
    description: "Quiz controls and result panels are laid out for the next backend phases.",
    to: "/quiz",
    actionLabel: "Open Generate Quiz",
  },
  {
    title: "Study Plan",
    description: "Plan cards are scaffolded for a simple AI-generated revision schedule.",
    to: "/study-plan",
    actionLabel: "Open Study Plan",
  },
  {
    title: "My Progress",
    description: "Progress visuals are ready for summary metrics once attempts are stored.",
    to: "/progress",
    actionLabel: "Open My Progress",
  },
];

export default function Dashboard() {
  const [apiStatus, setApiStatus] = useState("Checking backend...");

  useEffect(() => {
    let isMounted = true;

    getHealthStatus()
      .then((response) => {
        if (isMounted) {
          const appName = response.app_name || response.service || "Backend";
          setApiStatus(`${appName} is ${response.status}`);
        }
      })
      .catch(() => {
        if (isMounted) {
          setApiStatus("Backend unavailable. Start FastAPI on port 8000.");
        }
      });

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
            This Phase 1 screen focuses on structure, layout, and navigation for the assignment
            prototype.
          </p>
        </div>
        <div className="card status-card">
          <p className="card-label">Backend Status</p>
          <h3>{apiStatus}</h3>
          <p className="card-detail">Powered by the minimal `/health` endpoint.</p>
        </div>
      </div>

      <section className="hero-card card">
        <div>
          <p className="card-label">Smart Study Buddy</p>
          <h2>Personalized learning flow, staged for a clean assignment demo.</h2>
          <p>
            The interface is ready for materials, question answering, quizzes, study planning, and
            progress tracking in the next phases.
          </p>
        </div>
        <div className="hero-actions">
          <Link className="button button-primary" to="/materials">
            Explore Materials
          </Link>
          <Link className="button button-secondary" to="/ask">
            Try Ask & Explain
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
          <h2>Prepared screens for the core learning journey</h2>
        </div>
      </section>

      <section className="feature-grid">
        {features.map((feature) => (
          <FeatureCard key={feature.title} {...feature} />
        ))}
      </section>
    </section>
  );
}
