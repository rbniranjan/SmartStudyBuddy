import { useEffect, useMemo, useState } from "react";

import { generateStudyPlan, getLatestStudyPlan, getMaterials } from "../services/api";


const timeOptions = [
  "30 minutes per day",
  "1 hour per day",
  "2 hours per day",
  "3 hours per day",
  "Weekend only",
];

export default function StudyPlan() {
  const [materials, setMaterials] = useState([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [goal, setGoal] = useState("");
  const [availableTime, setAvailableTime] = useState(timeOptions[1]);
  const [latestPlan, setLatestPlan] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadPageData() {
      try {
        const materialsResponse = await getMaterials();
        if (!isMounted) {
          return;
        }

        setMaterials(materialsResponse);
        if (materialsResponse.length > 0) {
          setSelectedMaterialId(String(materialsResponse[0].id));
        }

        try {
          const planResponse = await getLatestStudyPlan();
          if (isMounted) {
            setLatestPlan(planResponse);
          }
        } catch (error) {
          if (isMounted && !String(error.message).includes("No study plan found yet")) {
            setErrorMessage(error.message || "Failed to load latest study plan.");
          }
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error.message || "Failed to load study plan page data.");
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

  const formattedPlanLines = useMemo(() => {
    if (!latestPlan?.plan_text) {
      return [];
    }
    return latestPlan.plan_text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }, [latestPlan]);

  async function handleGeneratePlan(event) {
    event.preventDefault();

    if (!selectedMaterialId) {
      setErrorMessage("Select a material before generating a study plan.");
      return;
    }

    if (!goal.trim()) {
      setErrorMessage("Enter a study goal before generating a plan.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await generateStudyPlan(Number(selectedMaterialId), goal.trim(), availableTime);
      setLatestPlan(response);
    } catch (error) {
      setErrorMessage(error.message || "Failed to generate study plan.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="page">
      <div className="page-header-simple">
        <p className="page-kicker">Study Plan</p>
        <h1>Generate a simple personalized study plan</h1>
        <p className="page-description">
          Combine your selected material, study goal, available time, and quiz progress into a
          practical assignment-level revision plan.
        </p>
      </div>

      {errorMessage ? <p className="feedback error-text">{errorMessage}</p> : null}

      <section className="content-grid two-column">
        <article className="card">
          <p className="card-label">Plan Generator</p>
          <h3>Set your study inputs</h3>
          <form className="stack-form" onSubmit={handleGeneratePlan}>
            <div className="field-group">
              <label className="field-label" htmlFor="study-plan-material">
                Study material
              </label>
              <select
                id="study-plan-material"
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
              <label className="field-label" htmlFor="study-plan-goal">
                Study goal
              </label>
              <textarea
                id="study-plan-goal"
                className="text-input text-area"
                rows="5"
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                placeholder="Example: I want to revise this topic clearly before my internal exam next week."
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="study-plan-time">
                Available time
              </label>
              <select
                id="study-plan-time"
                className="text-input"
                value={availableTime}
                onChange={(event) => setAvailableTime(event.target.value)}
              >
                {timeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="action-row">
              <button className="button button-primary" type="submit" disabled={isLoading || !materials.length}>
                {isLoading ? "Generating..." : "Generate Study Plan"}
              </button>
              {selectedMaterial ? <span className="meta-pill">Using: {selectedMaterial.title}</span> : null}
            </div>

            {!materials.length && !isBootstrapping ? (
              <div className="empty-state compact-empty-state">
                <h4>No materials ready</h4>
                <p>Upload a material first so the plan generator can build a focused revision path.</p>
              </div>
            ) : null}
          </form>
        </article>

        <article className="card">
          <p className="card-label">Latest Plan</p>
          <h3>Saved study plan summary</h3>
          {latestPlan ? (
            <div className="detail-stack">
              <div className="meta-pills">
                <span className="meta-pill">Material: {latestPlan.material_title}</span>
                <span className="meta-pill">Time: {latestPlan.available_time}</span>
              </div>
              <article className="mini-card">
                <h4>Study Goal</h4>
                <p>{latestPlan.goal}</p>
              </article>
              <article className="mini-card">
                <h4>Generated At</h4>
                <p>{new Date(latestPlan.created_at).toLocaleString()}</p>
              </article>
            </div>
          ) : (
            <div className="empty-state">
              <h4>No saved plan yet</h4>
              <p>Generate a study plan to see the latest saved version here.</p>
            </div>
          )}
        </article>
      </section>

      <section className="card">
        <p className="card-label">AI Recommended Plan</p>
        <h3>Plan text and focus topics</h3>
        {formattedPlanLines.length ? (
          <div className="detail-preview-list">
            {formattedPlanLines.map((line, index) => (
              <article className="mini-card" key={`${index}-${line.slice(0, 20)}`}>
                <p className="plan-line">{line}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h4>No generated plan yet</h4>
            <p>Your daily plan, focus topics, and revision notes will appear here after generation.</p>
          </div>
        )}
      </section>
    </section>
  );
}
