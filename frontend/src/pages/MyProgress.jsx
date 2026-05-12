import StatCard from "../components/StatCard";

const progressStats = [
  { label: "Total Quizzes", value: "00", detail: "Starts after quiz submission is enabled." },
  { label: "Average Score", value: "--", detail: "Displayed from stored attempts later." },
  { label: "Best Score", value: "--", detail: "Highest score will surface here." },
  { label: "Recent Trend", value: "Stable", detail: "Simple improvement trend planned." },
];

export default function MyProgress() {
  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">My Progress</p>
        <h1>Performance overview</h1>
        <p className="page-description">
          This screen will show assignment-level study metrics once quiz attempts and progress
          endpoints exist.
        </p>
      </div>

      <section className="stats-grid">
        {progressStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="content-grid two-column">
        <article className="card placeholder-card">
          <p className="card-label">Performance Trend</p>
          <h3>Chart placeholder</h3>
          <p>Simple bars or trend lines can be added here in a later phase.</p>
        </article>

        <article className="card placeholder-card">
          <p className="card-label">Learning Notes</p>
          <h3>Progress insight placeholder</h3>
          <p>Short takeaways based on quiz outcomes can be shown here.</p>
        </article>
      </section>
    </section>
  );
}
