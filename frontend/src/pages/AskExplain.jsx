import { useEffect, useMemo, useState } from "react";

import { askQuestion, getAskHistory, getMaterials } from "../services/api";


export default function AskExplain() {
  const [materials, setMaterials] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [question, setQuestion] = useState("");
  const [answerResult, setAnswerResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadPageData() {
      try {
        const [materialsResponse, historyResponse] = await Promise.all([
          getMaterials(),
          getAskHistory(),
        ]);

        if (!isMounted) {
          return;
        }

        setMaterials(materialsResponse);
        setHistoryItems(historyResponse);

        if (materialsResponse.length > 0) {
          setSelectedMaterialId(String(materialsResponse[0].id));
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error.message || "Failed to load Ask & Explain.");
        }
      } finally {
        if (isMounted) {
          setIsBootstrapping(false);
        }
      }
    }

    loadPageData();

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedMaterial = useMemo(
    () => materials.find((material) => String(material.id) === selectedMaterialId) || null,
    [materials, selectedMaterialId],
  );

  async function handleAsk(event) {
    event.preventDefault();

    if (!selectedMaterialId) {
      setErrorMessage("Select a material before asking a question.");
      return;
    }

    if (!question.trim()) {
      setErrorMessage("Enter a question before sending it.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await askQuestion(Number(selectedMaterialId), question.trim());
      setAnswerResult(response);
      setHistoryItems((currentItems) => [
        {
          id: response.id,
          material_id: response.material_id,
          question: response.question,
          answer: response.answer,
          model_name: null,
          created_at: new Date().toISOString(),
        },
        ...currentItems,
      ]);
    } catch (error) {
      setErrorMessage(error.message || "Failed to generate an answer.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">Ask & Explain</p>
        <h1>Ask questions from your uploaded study material</h1>
        <p className="page-description">
          This screen retrieves relevant chunks from the selected material and sends them to the AI
          model for a simple study-friendly explanation grounded in your selected notes.
        </p>
      </div>

      {errorMessage ? <p className="feedback error-text">{errorMessage}</p> : null}

      <section className="content-grid two-column">
        <article className="card">
          <p className="card-label">Question Panel</p>
          <h3>Ask from your selected material</h3>
          <form className="stack-form" onSubmit={handleAsk}>
            <div className="field-group">
              <label className="field-label" htmlFor="ask-material">
                Study material
              </label>
              <select
                id="ask-material"
                className="text-input"
                value={selectedMaterialId}
                onChange={(event) => setSelectedMaterialId(event.target.value)}
                disabled={isBootstrapping || materials.length === 0}
              >
                {materials.length === 0 ? (
                  <option value="">No materials uploaded yet</option>
                ) : (
                  materials.map((material) => (
                    <option key={material.id} value={material.id}>
                      {material.title} ({material.file_type.toUpperCase()})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="ask-question">
                Your question
              </label>
              <textarea
                id="ask-question"
                className="text-input text-area"
                rows="6"
                placeholder="Explain this topic in simple words. What is the main idea here?"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
            </div>

            <div className="action-row">
              <button className="button button-primary" type="submit" disabled={isLoading || !materials.length}>
                {isLoading ? "Asking..." : "Ask Now"}
              </button>
              {selectedMaterial ? (
                <span className="meta-pill">Using: {selectedMaterial.title}</span>
              ) : null}
            </div>

            {!materials.length && !isBootstrapping ? (
              <div className="empty-state compact-empty-state">
                <h4>No materials ready</h4>
                <p>Upload a TXT or PDF file first, then return here to ask grounded questions.</p>
              </div>
            ) : null}
          </form>
        </article>

        <article className="card">
          <p className="card-label">Answer Panel</p>
          <h3>AI explanation</h3>
          {answerResult ? (
            <div className="detail-stack">
              <p className="detail-summary">{answerResult.answer}</p>
              <div className="meta-pills">
                <span className="meta-pill">Material ID: {answerResult.material_id}</span>
                <span className="meta-pill">Source Chunks: {answerResult.sources.length}</span>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <h4>No answer yet</h4>
              <p>Choose a material, ask a question, and the answer will appear here with the retrieved source chunks.</p>
            </div>
          )}
        </article>
      </section>

      <section className="content-grid two-column">
        <article className="card">
          <p className="card-label">Retrieved Sources</p>
          <h3>Context used for the answer</h3>
          {answerResult?.sources?.length ? (
            <div className="detail-preview-list">
              {answerResult.sources.map((source, index) => (
                <article className="mini-card" key={`${source.chunk_id || "chunk"}-${index}`}>
                  <h4>Chunk {source.chunk_index ?? "?"}</h4>
                  <p>{source.text_preview}</p>
                  <p className="result-meta">
                    Chunk ID: {source.chunk_id ?? "n/a"} | Distance:{" "}
                    {typeof source.distance === "number" ? source.distance.toFixed(4) : "n/a"}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h4>No sources yet</h4>
              <p>Source cards will appear here after a question is answered.</p>
            </div>
          )}
        </article>

        <article className="card">
          <p className="card-label">Recent Questions</p>
          <h3>Your latest Ask history</h3>
          {historyItems.length ? (
            <div className="detail-preview-list">
              {historyItems.map((item) => (
                <article className="mini-card" key={item.id}>
                  <h4>{item.question}</h4>
                  <p>{item.answer || "Answer unavailable."}</p>
                  <p className="result-meta">
                    Material ID: {item.material_id ?? "n/a"} | Asked:{" "}
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h4>No recent questions</h4>
              <p>Your recent Ask & Explain history will appear here after the first question.</p>
            </div>
          )}
        </article>
      </section>
    </section>
  );
}
