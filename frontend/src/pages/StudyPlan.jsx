export default function StudyPlan() {
  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">Study Plan</p>
        <h1>Simple revision planner</h1>
        <p className="page-description">
          This screen is prepared for a short, assignment-level study plan generated from materials
          and performance.
        </p>
      </div>

      <section className="content-grid two-column">
        <article className="card placeholder-card">
          <p className="card-label">Plan Generator</p>
          <h3>Study plan controls placeholder</h3>
          <p>Plan duration and focus options will appear here in a later phase.</p>
        </article>

        <article className="card placeholder-card">
          <p className="card-label">Latest Plan</p>
          <h3>Day-wise plan placeholder</h3>
          <p>Generated revision cards and recommendations will be rendered in this panel.</p>
        </article>
      </section>
    </section>
  );
}
