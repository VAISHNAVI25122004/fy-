import { useState, useRef } from 'react'
import './index.css'

function App() {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('text') // 'text' or 'file'
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef(null)

  const handleTestQuery = async () => {
    if (!query) return;
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/v1/llm-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail?.[0]?.msg || data.detail || `HTTP Error ${response.status}`);
      }
      
      setResult(data);
    } catch (err) {
      console.error(err);
      setResult({ error: err.message === 'Failed to fetch' ? "Failed to connect to Sentinel backend. Is it running?" : err.message });
    }
    setLoading(false);
  }

  const handleFileUpload = async (file) => {
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      setResult({ error: "Only .csv files are supported for bulk processing." });
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch('http://localhost:8000/api/v1/sanitize-file', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `HTTP Error ${response.status}`);
      }

      // Download the cleansed file automatically
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sanitized_${file.name}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      
      setResult({ success: "File sanitized and downloaded successfully! All PII has been safely masked." });
    } catch (err) {
      console.error(err);
      setResult({ error: err.message === 'Failed to fetch' ? "Failed to connect to backend. Is it running?" : err.message });
    }
    setLoading(false);
  }

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"></div>
          Sentinel-DS
        </div>
        <div className="nav-item active">Dashboard</div>
        <div className="nav-item">Data Lineage</div>
        <div className="nav-item">Policy Rules</div>
        <div className="nav-item">Audit Logs</div>
        <div style={{marginTop: 'auto'}} className="nav-item">Settings</div>
      </aside>

      <main className="main-content">
        <div className="header">
          <h1>Privacy Control Center</h1>
          <p>Real-time PII auditing and LangGraph orchestration</p>
        </div>

        <div className="metrics-grid">
          <div className="metric-card">
            <h3>Queries Audited Today</h3>
            <p className="metric-value">1,204</p>
          </div>
          <div className="metric-card">
            <h3>PII Entities Masked</h3>
            <p className="metric-value" style={{color: 'var(--success)'}}>482</p>
          </div>
          <div className="metric-card">
            <h3>Active Policies</h3>
            <p className="metric-value">12</p>
          </div>
        </div>

        <div className="query-tester">
          <h2>Test Live PII Sanitization</h2>
          <p style={{color: 'var(--text-muted)'}}>Choose to test a real-time prompt or safely sanitize a bulk training dataset.</p>
          
          <div style={{display: 'flex', gap: '1rem', marginTop: '1.5rem', marginBottom: '1rem'}}>
             <button 
                onClick={() => { setActiveTab('text'); setResult(null); }} 
                style={{background: activeTab === 'text' ? 'var(--accent)' : 'transparent', border: '1px solid var(--accent)'}}
             >Text Input</button>
             <button 
                onClick={() => { setActiveTab('file'); setResult(null); }} 
                style={{background: activeTab === 'file' ? 'var(--accent)' : 'transparent', border: '1px solid var(--accent)'}}
             >Bulk CSV Upload</button>
          </div>

          {activeTab === 'text' ? (
            <div className="input-group">
              <input 
                type="text" 
                placeholder="e.g. Schedule a meeting with John Doe at john@example.com..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button onClick={handleTestQuery}>
                {loading ? 'Auditing...' : 'Run Audit'}
              </button>
            </div>
          ) : (
            <div 
              className={`drop-zone ${dragActive ? 'active' : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current.click()}
            >
              <input 
                ref={fileInputRef} 
                type="file" 
                accept=".csv" 
                style={{display: 'none'}} 
                onChange={(e) => handleFileUpload(e.target.files[0])} 
              />
              <p>Drag and drop a <strong>.csv</strong> file here, or <strong>click to browse</strong></p>
              <br/>
              {loading && <p style={{color: 'var(--accent)'}}>Sanitizing records securely in bulk... please wait.</p>}
            </div>
          )}

          {result && result.sanitized_query && activeTab === 'text' && (
            <div className="result-box">
              <h4 style={{marginTop: 0, color: 'var(--text-main)'}}>Sanitized Payload (Sent to LLM):</h4>
              <p style={{fontSize: '1.2rem', color: 'var(--warning)', marginTop: '0.5rem'}}>{result.sanitized_query}</p>
              
              <div style={{display: 'flex', gap: '2rem', marginTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem'}}>
                <div>
                  <small style={{color: 'var(--text-muted)'}}>Risk Score</small>
                  <div style={{fontWeight: 'bold'}}>
                    {typeof result?.risk_score === 'number' ? result.risk_score.toFixed(2) : result?.risk_score}
                  </div>
                </div>
                <div>
                  <small style={{color: 'var(--text-muted)'}}>Lineage Trace ID</small>
                  <div style={{fontWeight: 'bold', fontFamily: 'monospace'}}>{result.lineage_id}</div>
                </div>
              </div>
            </div>
          )}

          {result?.success && activeTab === 'file' && (
            <div className="result-box">
              <h4 style={{marginTop: 0, color: 'var(--success)'}}>Extraction Complete</h4>
              <p style={{fontSize: '1rem', color: 'var(--text-muted)'}}>{result.success}</p>
            </div>
          )}

          {result?.error && (
            <div className="result-box" style={{borderLeftColor: 'var(--danger)'}}>
              <p style={{color: 'var(--danger)', margin: 0}}>{result.error}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
