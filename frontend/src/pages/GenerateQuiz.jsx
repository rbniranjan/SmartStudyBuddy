export default function GenerateQuiz() {
  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">Generate Quiz</p>
        <h1>Quiz builder canvas</h1>
        <p className="page-description">
          This page will generate simple MCQ quizzes from uploaded notes once the AI flow is wired
          in.
        </p>
      </div>

      <section className="content-grid two-column">
        <article className="card placeholder-card">
          <p className="card-label">Quiz Controls</p>
          <h3>Material and question settings placeholder</h3>
          <p>Select source material, question count, and basic difficulty here in Phase 6.</p>
        </article>

        <article className="card placeholder-card">
          <p className="card-label">Quiz Preview</p>
          <h3>Question cards placeholder</h3>
          <p>Generated MCQs and submit flow will be shown in this section.</p>
        </article>
      </section>
    </section>
  );
}
