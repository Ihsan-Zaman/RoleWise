import { useRef, useState, type DragEvent, type FormEvent } from "react";
import type { MatchResult } from "../api/match";
import { MAX_TEXT_LENGTH } from "../shared/limits";
import { extractResumeText, validateResumeFile } from "./resumeFile";
import Keywords from "./Keywords";

export default function App() {
  const [resume, setResume] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [job, setJob] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readingFile, setReadingFile] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const extractionId = useRef(0);

  async function loadResumeFile(file?: File) {
    if (!file) return;
    const currentExtraction = ++extractionId.current;
    const validationError = validateResumeFile(file);
    setError("");

    if (validationError) {
      setError(validationError);
      setReadingFile(false);
      return;
    }

    setReadingFile(true);
    try {
      const text = await extractResumeText(file);
      if (currentExtraction !== extractionId.current) return;
      setResume(text);
      setResumeFileName(file.name);
      setResult(null);
    } catch (err) {
      if (currentExtraction === extractionId.current) {
        setError(err instanceof Error ? err.message : "We couldn't read that file.");
      }
    } finally {
      if (currentExtraction === extractionId.current) setReadingFile(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDraggingFile(false);
    void loadResumeFile(event.dataTransfer.files[0]);
  }

  function clearResume() {
    extractionId.current += 1;
    setReadingFile(false);
    setResume("");
    setResumeFileName("");
    setResult(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, job }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResult(data as MatchResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Rolewise home">
          <span className="brand-mark" aria-hidden="true">r.</span>
          <span>rolewise</span>
        </a>
        <div className="privacy-badge">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5.5 8V5.8a4.5 4.5 0 0 1 9 0V8M4.5 8h11v9h-11z" />
            <path d="M10 11.5v2" />
          </svg>
          <span>Files read on device</span>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-rule" /> A clearer view of your next move</span>
          <h1>Find your <span>next-role fit.</span></h1>
          <p>See where your experience meets the opportunity—and what you can bring forward.</p>
        </div>
        <div className="hero-note">
          <div className="hero-note-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48">
              <path d="M24 5.5 28.6 19.4 42.5 24l-13.9 4.6L24 42.5l-4.6-13.9L5.5 24l13.9-4.6L24 5.5Z" />
              <path d="m36.5 5.5 1.7 5.3 5.3 1.7-5.3 1.7-1.7 5.3-1.7-5.3-5.3-1.7 5.3-1.7 1.7-5.3Z" />
            </svg>
          </div>
          <div>
            <strong>Thoughtful career clarity</strong>
            <span>A practical starting point for your application.</span>
          </div>
        </div>
      </section>

      <ol className="progress-steps" aria-label="Match your resume to a job">
        <li className="current"><span>01</span> Your experience</li>
        <li className="step-connector" aria-hidden="true" />
        <li><span>02</span> The opportunity</li>
      </ol>

      <form className="analysis-form" onSubmit={handleSubmit}>
        <section className="panel">
          <div className="panel-heading">
            <span className="step-number">01</span>
            <div className="panel-title">
              <h2>Your experience</h2>
              <p>Start with your resume</p>
            </div>
            <span className="file-types">PDF&nbsp; · &nbsp;DOCX&nbsp; · &nbsp;TXT</span>
          </div>

          <div
            className={`upload-area${draggingFile ? " is-dragging" : ""}`}
            aria-busy={readingFile}
            onDragOver={(event) => {
              event.preventDefault();
              setDraggingFile(true);
            }}
            onDragLeave={(event) => {
              const nextTarget = event.relatedTarget;
              if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
                setDraggingFile(false);
              }
            }}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              className="visually-hidden"
              id="resume-file"
              type="file"
              tabIndex={-1}
              aria-hidden="true"
              accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => {
                void loadResumeFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
            <span className="upload-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 16V4m0 0L7 9m5-5 5 5M5 15v4h14v-4" /></svg>
            </span>
            <div className="upload-copy" aria-live="polite">
              <strong>{readingFile ? "Reading your resume…" : "Drop your resume here"}</strong>
              <span>or browse files from your device · up to 10 MB</span>
            </div>
            <button className="secondary-button" type="button" onClick={() => fileInputRef.current?.click()}>
              Browse
            </button>
          </div>

          {resumeFileName && (
            <div className="file-loaded" aria-live="polite">
              <span className="file-type-icon" aria-hidden="true">{resumeFileName.split(".").pop()?.toUpperCase() ?? "FILE"}</span>
              <span className="file-name" title={resumeFileName}>{resumeFileName}</span>
              <span className="file-status"><span /> Ready</span>
              <button className="text-button" type="button" onClick={clearResume}>Remove</button>
            </div>
          )}

          <div className="field-heading">
            <label htmlFor="resume-text">Or paste your resume</label>
            <span>Contact details not needed</span>
          </div>
          <textarea
            id="resume-text"
            value={resume}
            onChange={(event) => {
              extractionId.current += 1;
              setReadingFile(false);
              setResume(event.target.value);
              setResumeFileName("");
              setResult(null);
              setError("");
            }}
            maxLength={MAX_TEXT_LENGTH}
            placeholder="Add your experience, skills, and achievements…"
            required
          />
          <div className="field-meta">
            <span>Keep it focused on the experience that matters.</span>
            <span>{resume.length.toLocaleString()} <span className="count-limit">/ {MAX_TEXT_LENGTH.toLocaleString()}</span></span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <span className="step-number step-number-muted">02</span>
            <div className="panel-title">
              <h2>The opportunity</h2>
              <p>What are they looking for?</p>
            </div>
          </div>
          <div className="field-heading job-field-heading">
            <label htmlFor="job-text">Job description</label>
            <span>Paste the full listing</span>
          </div>
          <textarea
            id="job-text"
            value={job}
            onChange={(event) => {
              setJob(event.target.value);
              setResult(null);
              setError("");
            }}
            maxLength={MAX_TEXT_LENGTH}
            placeholder="Paste the job description here. Include responsibilities and qualifications for a more useful comparison…"
            required
          />
          <div className="field-meta">
            <span>Responsibilities + requirements work best.</span>
            <span>{job.length.toLocaleString()} <span className="count-limit">/ {MAX_TEXT_LENGTH.toLocaleString()}</span></span>
          </div>
          <div className="help-card">
            <span className="help-icon" aria-hidden="true">i</span>
            <span>Use the complete listing to get a more balanced comparison.</span>
          </div>
        </section>

        <div className="form-footer">
          <p className="privacy-note">
            <span className="privacy-dot" aria-hidden="true" />
            Your file is read in this browser. Only its extracted text is sent to Gemini when you compare.
          </p>
          <button className="primary-button" disabled={loading || readingFile || !resume.trim() || !job.trim()}>
            {loading ? "Finding your fit…" : readingFile ? "Reading resume…" : "Find my fit"}
            {!loading && !readingFile && (
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10h12m-5-5 5 5-5 5" /></svg>
            )}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="error">{error}</p>}

      {result && (
        <section className="panel result-panel" aria-live="polite">
          <div className="result-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow-rule" /> YOUR ROLEWISE READOUT</span>
              <h2>A clearer picture of your fit.</h2>
            </div>
            <span className="estimate-badge">AI ESTIMATE</span>
          </div>
          <div className="result-overview">
            <div className="score-ring" style={{ background: `conic-gradient(#bd8055 ${result.score * 3.6}deg, #e9edf1 0deg)` }}>
              <div className="score-ring-center">
                <strong>{result.score}</strong>
                <span>out of 100</span>
              </div>
            </div>
            <p>Use this as a guide, not a guarantee. Explore the overlap and gaps below to decide what to emphasize.</p>
          </div>
          <div className="result-columns">
            <Keywords title="Strengths to highlight" items={result.matchedKeywords} tone="good" />
            <Keywords title="Skills to address" items={result.missingKeywords} tone="bad" />
          </div>
          <div className="suggestions">
            <h2>Ways to strengthen your application</h2>
            {result.suggestions.length ? (
              <ol>{result.suggestions.map((suggestion, index) => <li key={index}>{suggestion}</li>)}</ol>
            ) : (
              <p>No suggestions available for this comparison.</p>
            )}
          </div>
        </section>
      )}

      <footer className="page-footer">
        <span><span className="footer-brand">rolewise</span> · Make your experience count.</span>
        <span>An estimate to support your judgment—not replace it.</span>
      </footer>
    </main>
  );
}
