export default function AskExplain() {
  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">Ask & Explain</p>
        <h1>Context-based question workspace</h1>
        <p className="page-description">
          The final version will retrieve relevant study chunks and generate grounded answers from
          uploaded material.
        </p>
      </div>

      <section className="content-grid two-column">
        <article className="card placeholder-card">
          <p className="card-label">Question Panel</p>
          <h3>Prompt area placeholder</h3>
          <p>Question input, material selector, and Ask button will be added in Phase 5.</p>
        </article>

        <article className="card placeholder-card">
          <p className="card-label">Answer Panel</p>
          <h3>Explanation output placeholder</h3>
          <p>AI answer, source snippets, and fallback state will appear here later.</p>
        </article>
      </section>
    </section>
  );
}
