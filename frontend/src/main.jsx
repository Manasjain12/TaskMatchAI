import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import './styles.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const api = axios.create({ baseURL: API });

function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('user@kaamconnect.local');
  const [password, setPassword] = useState('password');
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('request');
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [preferredTime, setPreferredTime] = useState('Flexible');
  const [extraMessage, setExtraMessage] = useState('');
  const [requests, setRequests] = useState([]);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  async function login(e) {
    e.preventDefault();
    try {
      const r = await api.post('/auth/login', { email, password });
      setUser(r.data);
      setTab(r.data.role === 'WORKER' ? 'worker' : 'request');
      setNotice(`Welcome, ${r.data.name}!`);
    } catch (err) {
      setNotice(err.response?.data?.message || 'Login failed. Check your email and password.');
    }
  }

  function logout() {
    setUser(null); setResult(null); setAnalysis(null); setRequests([]);
    setTab('request'); setNotice('');
  }

  async function analyze() {
    if (!text.trim()) { setNotice('Please describe the service you need first.'); return; }
    setLoading(true); setNotice('');
    try {
      const a = await api.post('/ai/analyze', { text });
      setAnalysis(a.data);
      const m = await api.post('/matching/proposed', {
        text, latitude: 22.7196, longitude: 75.8577, topK: 8
      });
      setResult(m.data);
    } catch (e) {
      setNotice(e.response?.data?.message || 'Could not reach the backend. Make sure the Node.js backend is running on port 8080.');
    } finally { setLoading(false); }
  }

  async function submitRequest(e) {
    e.preventDefault();
    if (!selectedWorker || !user) return;
    setSaving(true); setNotice('');
    try {
      const skills = (analysis?.requiredSkills || []).join(', ');
      await api.post('/requests', {
        userId: user.userId,
        workerId: selectedWorker.workerId,
        description: [text.trim(), extraMessage.trim()].filter(Boolean).join('\nAdditional details: '),
        category: analysis?.category || selectedWorker.category,
        problem: text.trim(),
        urgency: analysis?.urgency || 'LOW',
        requiredSkills: skills,
        latitude: 22.7196,
        longitude: 75.8577,
        preferredTime
      });
      setSelectedWorker(null); setExtraMessage('');
      setNotice(`Your request has been sent to ${selectedWorker.name}. You can track it in My Jobs.`);
      setTab('jobs');
      await loadRequests('customer');
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not send the request. Please try again.');
    } finally { setSaving(false); }
  }

  async function loadRequests(kind = user?.role === 'WORKER' ? 'worker' : 'customer') {
    if (!user) return;
    try {
      const r = await api.get(`/requests/${kind}/${user.userId}`);
      setRequests(r.data);
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not load requests.');
    }
  }

  async function updateRequest(requestId, status) {
    try {
      await api.patch(`/requests/${requestId}/status`, { status });
      setNotice(`Request updated: ${status.replace('_', ' ').toLowerCase()}.`);
      await loadRequests(user?.role === 'WORKER' ? 'worker' : 'customer');
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not update this request.');
    }
  }

  useEffect(() => {
    if (user && (tab === 'jobs' || tab === 'worker')) {
      loadRequests(user.role === 'WORKER' ? 'worker' : 'customer');
    }
  }, [tab, user]);

  if (!user) return (
    <div className="auth">
      <div className="auth-card">
        <div className="logo">🔧 TaskMatch AI</div>
        <h1>Find the right skilled worker</h1>
        <p>Describe your problem naturally. Our intelligent matching system understands your needs and recommends suitable workers.</p>
        <form onSubmit={login}>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" required />
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required />
          <button className="full">Login</button>
        </form>
        <div className="demo-box">
          <b>Demo accounts</b>
          <span>Customer: user@kaamconnect.local / password</span>
          <span>Plumber: plumber@kaamconnect.local / password</span>
          <span>Electrician: electrician@kaamconnect.local / password</span>
        </div>
        {notice && <p className="notice">{notice}</p>}
      </div>
    </div>
  );

  const isWorker = user.role === 'WORKER';

  return (
    <div>
      <header>
        <div className="brand">🔧 TaskMatch AI</div>
        <div className="header-user"><span>{user.name} · {user.role}</span><button className="ghost" onClick={logout}>Logout</button></div>
      </header>
      <main>
        <section className="hero">
          <div>
            <span className="pill">AI-ASSISTED MATCHING</span>
            <h1>Your problem.<br/><span>Right worker.</span></h1>
            <p>Describe what you need in everyday language. TaskMatch AI identifies the service, required skills and urgency, then ranks suitable local professionals.</p>
          </div>
          <div className="hero-icon">🛠️</div>
        </section>

        <nav>
          {!isWorker && <button className={tab === 'request' ? 'active' : ''} onClick={() => setTab('request')}>New Request</button>}
          {!isWorker && <button className={tab === 'research' ? 'active' : ''} onClick={() => setTab('research')}>Research Experiment</button>}
          <button className={tab === (isWorker ? 'worker' : 'jobs') ? 'active' : ''} onClick={() => setTab(isWorker ? 'worker' : 'jobs')}>{isWorker ? 'Worker Requests' : 'My Jobs'}</button>
        </nav>

        {notice && <div className="notice-banner"><span>{notice}</span><button onClick={() => setNotice('')}>×</button></div>}

        {tab === 'request' && !isWorker && <section className="grid">
          <div className="card request">
            <h2>What do you need?</h2>
            <textarea value={text} onChange={e => setText(e.target.value)} placeholder='Example: "My kitchen sink is leaking and I need a plumber today."' />
            <button onClick={analyze} disabled={loading}>{loading ? 'Finding workers...' : 'Find Suitable Workers'}</button>
            {analysis && <div className="analysis">
              <h3>AI Job Understanding</h3>
              <div className="chips"><b>{analysis.category}</b><b>{analysis.urgency}</b><b>{analysis.preferredTime}</b></div>
              <p><strong>Required skills:</strong> {(analysis.requiredSkills || []).join(', ')}</p>
            </div>}
          </div>
          <div className="card">
            <div className="section-heading"><h2>Recommended Workers</h2><span className="subtle">{result?.workers?.length || 0} matches</span></div>
            {result?.workers?.length ? result.workers.map((w, i) => (
              <div className="worker" key={w.workerId}>
                <div className="avatar">{(w.name || 'W')[0]}</div>
                <div className="worker-main">
                  <div className="worker-top"><strong>#{i + 1} {w.name}</strong><span>⭐ {w.rating ?? 'New'}</span></div>
                  <small>{w.category} · {w.experienceYears ?? 0} yrs experience · {w.distanceKm} km away</small>
                  <p>{w.bio || 'Skilled local service provider'}</p>
                  <div className="score">Match score <b>{Math.round((w.score || 0) * 100)}%</b><span className="bar"><i style={{width: `${(w.score || 0) * 100}%`}} /></span></div>
                  <div className="worker-actions">
                    <button className="small secondary" onClick={() => setSelectedWorker(w)}>View & Select</button>
                    <button className="small" onClick={() => setSelectedWorker(w)}>Send Request</button>
                  </div>
                </div>
              </div>
            )) : <p className="muted">Enter your problem and select Find Suitable Workers to see recommendations.</p>}
          </div>
        </section>}

        {tab === 'research' && <section className="card">
          <h2>Baseline vs Proposed Matching</h2>
          <p>Compare conventional category + distance + rating matching with semantic and context-aware ranking.</p>
          <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Enter a service problem for the experiment" />
          <button onClick={async () => {
            if (!text.trim()) return setNotice('Enter a test request first.');
            try {
              const r = await api.post('/matching/compare', {text, latitude:22.7196, longitude:75.8577, topK:5, groundTruthWorkerIds:[]});
              setResult({comparison:r.data});
            } catch { setNotice('Could not run research comparison.'); }
          }}>Run Experiment</button>
          {result?.comparison?.metrics && <div className="experiment"><pre>{JSON.stringify(result.comparison.metrics, null, 2)}</pre><p>Use a manually labelled ground-truth dataset before drawing research conclusions.</p></div>}
        </section>}

        {(tab === 'jobs' || tab === 'worker') && <section className="card">
          <div className="section-heading"><div><h2>{isWorker ? 'Incoming Service Requests' : 'My Jobs & Requests'}</h2><p className="subtle">{isWorker ? 'Review customer requests and accept or reject each job.' : 'Track the status of requests you have sent to workers.'}</p></div><button className="secondary" onClick={() => loadRequests(isWorker ? 'worker' : 'customer')}>Refresh</button></div>
          {requests.length === 0 ? <div className="empty">{isWorker ? 'No service requests received yet.' : 'No requests sent yet. Find a worker and send your first request.'}</div> :
            requests.map(r => <div className="request-row" key={r.requestId}>
              <div className="request-row-top"><div><strong>{isWorker ? r.customerName : r.workerName}</strong><span className={`status ${r.status.toLowerCase()}`}>{r.status.replace('_',' ')}</span></div><small>Request #{r.requestId}</small></div>
              <p>{r.description}</p>
              <div className="request-meta"><span>{r.category || r.workerCategory}</span><span>Urgency: {r.urgency || 'Not specified'}</span><span>Preferred: {r.preferredTime || 'Flexible'}</span></div>
              {isWorker && r.status === 'PENDING' && <div className="worker-actions"><button className="small" onClick={() => updateRequest(r.requestId,'ACCEPTED')}>Accept Request</button><button className="small danger" onClick={() => updateRequest(r.requestId,'REJECTED')}>Reject</button></div>}
              {isWorker && r.status === 'ACCEPTED' && <button className="small" onClick={() => updateRequest(r.requestId,'IN_PROGRESS')}>Start Job</button>}
              {isWorker && r.status === 'IN_PROGRESS' && <button className="small" onClick={() => updateRequest(r.requestId,'COMPLETED')}>Mark Completed</button>}
            </div>)
          }
        </section>}
      </main>

      {selectedWorker && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedWorker(null); }}>
        <form className="modal" onSubmit={submitRequest}>
          <button type="button" className="modal-close" onClick={() => setSelectedWorker(null)}>×</button>
          <span className="pill blue-pill">CONFIRM SERVICE REQUEST</span>
          <h2>Send request to {selectedWorker.name}</h2>
          <div className="selected-worker"><div className="avatar">{selectedWorker.name[0]}</div><div><b>{selectedWorker.category}</b><small>⭐ {selectedWorker.rating} · {selectedWorker.experienceYears} years experience · {selectedWorker.distanceKm} km away</small></div></div>
          <label>Problem description</label>
          <textarea value={text} readOnly />
          <label>Preferred date / time</label>
          <select value={preferredTime} onChange={e => setPreferredTime(e.target.value)}>
            <option>Flexible</option><option>Today</option><option>Tomorrow</option><option>Morning (9 AM – 12 PM)</option><option>Afternoon (12 PM – 4 PM)</option><option>Evening (4 PM – 8 PM)</option>
          </select>
          <label>Additional message (optional)</label>
          <textarea value={extraMessage} onChange={e => setExtraMessage(e.target.value)} placeholder="Add your address or any details the worker should know..." />
          <p className="subtle">Your request will be sent as Pending until the worker responds.</p>
          <div className="modal-actions"><button type="button" className="secondary" onClick={() => setSelectedWorker(null)}>Cancel</button><button disabled={saving}>{saving ? 'Sending...' : 'Confirm & Send Request'}</button></div>
        </form>
      </div>}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
