export default function QuizHistory() {
  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">My Quiz History</p>
        <h1>Attempt timeline</h1>
        <p className="page-description">
          Past attempts, scores, and quick review details will be displayed here after quiz
          submission is implemented.
        </p>
      </div>

      <section className="content-grid two-column">
        <article className="card placeholder-card">
          <p className="card-label">History List</p>
          <h3>No attempts yet</h3>
          <p>Submitted quiz records will be listed with date, material, and score.</p>
        </article>

        <article className="card placeholder-card">
          <p className="card-label">Attempt Summary</p>
          <h3>Review panel placeholder</h3>
          <p>A concise breakdown of answers and performance will appear here.</p>
        </article>
      </section>
    </section>
  );
}
