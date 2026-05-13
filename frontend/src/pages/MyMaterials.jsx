import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  deleteMaterial,
  getMaterial,
  getMaterials,
  searchMaterial,
  uploadMaterial,
} from "../services/api";

export default function MyMaterials() {
  const [materials, setMaterials] = useState([]);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isFetchingDetail, setIsFetchingDetail] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadMaterials();
  }, []);

  async function loadMaterials() {
    setIsLoading(true);
    setError("");

    try {
      const response = await getMaterials();
      setMaterials(response);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUpload(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!file) {
      setError("Choose a PDF or TXT file before uploading.");
      return;
    }

    setIsUploading(true);

    try {
      await uploadMaterial(file, title);
      setMessage("Material uploaded and processed successfully.");
      setTitle("");
      setFile(null);
      setHasSearched(false);
      setSearchResults([]);

      const fileInput = document.getElementById("material-file-input");
      if (fileInput) {
        fileInput.value = "";
      }

      await loadMaterials();
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setIsUploading(false);
    }
  }

  async function handleView(materialId) {
    setIsFetchingDetail(true);
    setError("");
    setHasSearched(false);
    setSearchResults([]);
    setSearchQuery("");

    try {
      const detail = await getMaterial(materialId);
      setSelectedMaterial(detail);
    } catch (detailError) {
      setError(detailError.message);
    } finally {
      setIsFetchingDetail(false);
    }
  }

  async function handleDelete(materialId) {
    setMessage("");
    setError("");

    try {
      await deleteMaterial(materialId);
      setMessage("Material deleted successfully.");
      if (selectedMaterial?.id === materialId) {
        setSelectedMaterial(null);
        setHasSearched(false);
        setSearchQuery("");
        setSearchResults([]);
      }
      await loadMaterials();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  async function handleSearch(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!selectedMaterial) {
      setError("Select a material first.");
      return;
    }

    if (!searchQuery.trim()) {
      setError("Enter a search query.");
      return;
    }

    setIsSearching(true);
    setHasSearched(true);

    try {
      const matches = await searchMaterial(selectedMaterial.id, searchQuery.trim());
      setSearchResults(matches);
    } catch (searchError) {
      setError(searchError.message);
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">My Materials</p>
        <h1>Study material hub</h1>
        <p className="page-description">
          Upload PDF or TXT notes, review processing status, inspect chunk previews, and validate
          vector search before moving into the AI and quiz flows.
        </p>
      </div>

      <section className="content-grid two-column">
        <article className="card">
          <p className="card-label">Upload Material</p>
          <h3>Add a PDF or TXT file</h3>
          <p>Supported formats: PDF and TXT only. Files are processed locally through the backend.</p>

          <form className="stack-form" onSubmit={handleUpload}>
            <label className="field-group">
              <span className="field-label">Material Title (optional)</span>
              <input
                className="text-input"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="For example: DBMS Unit 1 Notes"
              />
            </label>

            <label className="field-group">
              <span className="field-label">Choose File</span>
              <input
                id="material-file-input"
                className="file-input"
                type="file"
                accept=".pdf,.txt"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />
            </label>

            <button className="button button-primary" disabled={isUploading} type="submit">
              {isUploading ? "Uploading..." : "Upload Material"}
            </button>
          </form>

          {message ? <p className="feedback success-text">{message}</p> : null}
          {error ? <p className="feedback error-text">{error}</p> : null}
        </article>

        <article className="card">
          <p className="card-label">Material Detail</p>
          <h3>{selectedMaterial ? selectedMaterial.title : "Select a material to view"}</h3>
          {isFetchingDetail ? <p>Loading material detail...</p> : null}

          {!isFetchingDetail && selectedMaterial ? (
            <div className="detail-stack">
              <div className="meta-pills">
                <span className="meta-pill">{selectedMaterial.file_type.toUpperCase()}</span>
                <span className="meta-pill">{selectedMaterial.status}</span>
                <span className="meta-pill">{selectedMaterial.chunk_count} chunks</span>
              </div>
              <p className="detail-summary">{selectedMaterial.summary}</p>

              <form className="search-form" onSubmit={handleSearch}>
                <label className="field-group search-field">
                  <span className="field-label">Search in Material</span>
                  <input
                    className="text-input"
                    type="text"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search a topic or term from this material"
                  />
                </label>
                <button className="button button-primary" disabled={isSearching} type="submit">
                  {isSearching ? "Searching..." : "Search"}
                </button>
              </form>

              <div className="detail-preview-list">
                {hasSearched ? (
                  searchResults.length > 0 ? (
                    searchResults.map((result) => (
                      <article className="mini-card" key={result.document_id}>
                        <p className="card-label">
                          Match {typeof result.chunk_index === "number" ? result.chunk_index + 1 : "-"}
                        </p>
                        <p>{result.chunk_text}</p>
                        <p className="result-meta">
                          Distance:{" "}
                          {typeof result.distance === "number" ? result.distance.toFixed(4) : "n/a"}
                        </p>
                      </article>
                    ))
                  ) : (
                    <article className="mini-card">
                      <p className="card-label">Search Results</p>
                      <p>No matching chunks were found for this query.</p>
                    </article>
                  )
                ) : (
                  selectedMaterial.chunks.slice(0, 3).map((chunk) => (
                    <article className="mini-card" key={chunk.id}>
                      <p className="card-label">Chunk {chunk.chunk_index + 1}</p>
                      <p>{chunk.chunk_text_preview}</p>
                    </article>
                  ))
                )}
              </div>

              <div className="action-row">
                <Link className="button button-secondary" to="/ask">
                  Open Ask & Explain
                </Link>
                <Link className="button button-secondary" to="/quiz">
                  Open Generate Quiz
                </Link>
              </div>
            </div>
          ) : null}

          {!isFetchingDetail && !selectedMaterial ? (
            <div className="empty-state">
              <h4>No material selected</h4>
              <p>Open any uploaded material to view its summary, preview chunks, and search results.</p>
            </div>
          ) : null}
        </article>
      </section>

      <section className="card">
        <div className="materials-header">
          <div>
            <p className="card-label">Uploaded Materials</p>
            <h3>Your current study library</h3>
          </div>
          <button className="button button-secondary" onClick={loadMaterials} type="button">
            Refresh List
          </button>
        </div>

        {isLoading ? <p>Loading materials...</p> : null}

        {!isLoading && materials.length === 0 ? (
          <div className="empty-state">
            <h4>No materials uploaded yet</h4>
            <p>Add a PDF or TXT file to start building your study library for the demo.</p>
          </div>
        ) : null}

        {!isLoading && materials.length > 0 ? (
          <div className="materials-list">
            {materials.map((material) => (
              <article className="mini-card material-row" key={material.id}>
                <div>
                  <h4>{material.title}</h4>
                  <p>
                    {material.file_type.toUpperCase()} · {material.status} ·{" "}
                    {new Date(material.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="material-actions">
                  <button
                    className="button button-secondary"
                    onClick={() => handleView(material.id)}
                    type="button"
                  >
                    View Details
                  </button>
                  <Link className="button button-secondary" to="/ask">
                    Ask & Explain
                  </Link>
                  <Link className="button button-secondary" to="/quiz">
                    Generate Quiz
                  </Link>
                  <button
                    className="button button-danger"
                    onClick={() => handleDelete(material.id)}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </section>
  );
}
