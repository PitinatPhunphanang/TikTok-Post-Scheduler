import { useState, useEffect } from 'react'
import './App.css'

interface ServiceStatus {
  name: string;
  status: 'online' | 'offline' | 'checking';
  url: string;
  details?: string;
}

function App() {
  const [statuses, setStatuses] = useState<ServiceStatus[]>([
    { name: 'API Gateway', status: 'checking', url: 'http://localhost:4000' },
    { name: 'Post Service', status: 'checking', url: 'http://localhost:4000/posts/status' },
    { name: 'Scheduler Service', status: 'checking', url: 'http://localhost:4000/scheduler/status' },
  ])

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [userProfile, setUserProfile] = useState<any>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  
  const [taskData, setTaskData] = useState('')
  const [taskResult, setTaskResult] = useState<any>(null)
  const [taskLoading, setTaskLoading] = useState(false)

  const checkHealth = async () => {
    // Check API Gateway health
    let gatewayOnline = false;
    try {
      const res = await fetch('http://localhost:4000');
      if (res.ok || res.status === 404) {
        gatewayOnline = true;
      }
    } catch (e) {
      gatewayOnline = false;
    }

    // Update statuses based on gateway status
    setStatuses(prev => prev.map(s => {
      if (s.name === 'API Gateway') {
        return { ...s, status: gatewayOnline ? 'online' : 'offline' };
      }
      return s;
    }));

    if (gatewayOnline) {
      // Check Post Service via Gateway proxy
      try {
        const res = await fetch('http://localhost:4000/posts/status');
        const data = await res.json();
        setStatuses(prev => prev.map(s => s.name === 'Post Service' ? { ...s, status: data.status === 'ok' ? 'online' : 'offline', details: data.message } : s));
      } catch (e) {
        setStatuses(prev => prev.map(s => s.name === 'Post Service' ? { ...s, status: 'offline' } : s));
      }

      // Check Scheduler Service via Gateway proxy
      try {
        const res = await fetch('http://localhost:4000/scheduler/status');
        const data = await res.json();
        setStatuses(prev => prev.map(s => s.name === 'Scheduler Service' ? { ...s, status: data.status === 'ok' ? 'online' : 'offline', details: data.message } : s));
      } catch (e) {
        setStatuses(prev => prev.map(s => s.name === 'Scheduler Service' ? { ...s, status: 'offline' } : s));
      }
    } else {
      setStatuses(prev => prev.map(s => s.name !== 'API Gateway' ? { ...s, status: 'offline' } : s));
    }
  }

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const getProfile = async (authToken: string) => {
    try {
      const res = await fetch('http://localhost:4000/auth/profile', {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setUserProfile(data);
      } else {
        handleLogout();
      }
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    if (token) {
      getProfile(token);
    }
  }, [token]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = isLogin ? 'login' : 'register';
    const body = isLogin ? { email, password } : { email, password, username };

    try {
      const res = await fetch(`http://localhost:4000/auth/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      if (data.access_token) {
        localStorage.setItem('token', data.access_token);
        setToken(data.access_token);
      } else if (!isLogin) {
        setIsLogin(true);
        alert('Registration successful! Please login.');
      }
    } catch (err: any) {
      setAuthError(err.message);
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUserProfile(null);
  }

  const triggerJob = async () => {
    if (!taskData.trim()) return;
    setTaskLoading(true);
    setTaskResult(null);
    try {
      const res = await fetch('http://localhost:4000/scheduler/schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ data: taskData })
      });
      const data = await res.json();
      setTaskResult(data);
    } catch (e: any) {
      setTaskResult({ error: e.message });
    } finally {
      setTaskLoading(false);
    }
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo-container">
          <span className="logo-badge">📅 Tikscheduling Sandbox</span>
          <h1>TikTok Post Scheduler</h1>
        </div>
        <p className="subtitle">Dockerized TCP Microservices Architecture (Post & Scheduler Services)</p>
      </header>

      <main className="app-content">
        {/* Status Dashboard */}
        <section className="dashboard-section card">
          <h2>🔌 Architecture Status</h2>
          <div className="status-grid">
            <div className="status-card active-card">
              <div className="status-dot online"></div>
              <h3>Frontend App</h3>
              <p className="status-url">http://localhost:3000</p>
              <span className="badge">Vite + React TS</span>
            </div>
            {statuses.map((s, idx) => (
              <div key={idx} className={`status-card ${s.status}-card`}>
                <div className={`status-dot ${s.status}`}></div>
                <h3>{s.name}</h3>
                <p className="status-url">{s.url}</p>
                <span className="badge">{s.status.toUpperCase()}</span>
                {s.details && <p className="status-details">{s.details}</p>}
              </div>
            ))}
          </div>
          <button className="btn btn-secondary" onClick={checkHealth}>Refresh Status</button>
        </section>

        <div className="two-column-grid">
          {/* User Auth Section */}
          <section className="auth-section card">
            {userProfile ? (
              <div className="profile-container">
                <h2>👤 Authenticated User</h2>
                <div className="profile-details">
                  <p><strong>Email:</strong> {userProfile.email}</p>
                  <p><strong>ID:</strong> {userProfile.id || userProfile.sub}</p>
                  <p><strong>Role:</strong> TikTok Content Manager</p>
                </div>
                <button className="btn btn-danger" onClick={handleLogout}>Sign Out</button>
              </div>
            ) : (
              <div>
                <h2>{isLogin ? '🔑 Sign In' : '📝 Register'}</h2>
                <form onSubmit={handleAuth} className="auth-form">
                  {!isLogin && (
                    <div className="form-group">
                      <label htmlFor="username">Username</label>
                      <input 
                        type="text" 
                        id="username" 
                        value={username} 
                        onChange={e => setUsername(e.target.value)} 
                        placeholder="john_doe" 
                        required 
                      />
                    </div>
                  )}
                  <div className="form-group">
                    <label htmlFor="email">Email Address</label>
                    <input 
                      type="email" 
                      id="email" 
                      value={email} 
                      onChange={e => setEmail(e.target.value)} 
                      placeholder="user@example.com" 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="password">Password</label>
                    <input 
                      type="password" 
                      id="password" 
                      value={password} 
                      onChange={e => setPassword(e.target.value)} 
                      placeholder="••••••••" 
                      required 
                    />
                  </div>
                  {authError && <div className="error-message">{authError}</div>}
                  <button type="submit" className="btn btn-primary">
                    {isLogin ? 'Sign In' : 'Sign Up'}
                  </button>
                </form>
                <p className="toggle-auth">
                  {isLogin ? "Don't have an account? " : "Already have an account? "}
                  <button className="link-btn" onClick={() => setIsLogin(!isLogin)}>
                    {isLogin ? 'Register here' : 'Sign in here'}
                  </button>
                </p>
              </div>
            )}
          </section>

          {/* Business Logic BullMQ Queue Test Section */}
          <section className="business-section card">
            <h2>⚡ Scheduler Service (Redis + BullMQ)</h2>
            <p className="section-desc">Trigger delayed asynchronous worker jobs to simulate publishing scheduled posts.</p>
            
            <div className="form-group">
              <label htmlFor="taskData">Post Details (JSON or Caption)</label>
              <textarea 
                id="taskData" 
                rows={3} 
                value={taskData} 
                onChange={e => setTaskData(e.target.value)} 
                placeholder="e.g. { 'videoUrl': 'http://tiktok.com/v123', 'caption': 'My awesome post!', 'scheduleAt': '2026-06-10T15:00:00Z' }"
                disabled={!token}
              />
            </div>
            
            {!token && <div className="warning-box">⚠️ Please authenticate first to schedule a post.</div>}
            
            <button 
              className="btn btn-primary" 
              onClick={triggerJob} 
              disabled={!token || taskLoading || !taskData.trim()}
            >
              {taskLoading ? 'Scheduling...' : 'Schedule TikTok Post'}
            </button>

            {taskResult && (
              <div className="result-container">
                <h4>Queue Job Status:</h4>
                <pre>{JSON.stringify(taskResult, null, 2)}</pre>
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="app-footer">
        <p>Developed under NestJS Candidate Learning Assessment Program — Tikscheduling.</p>
      </footer>
    </div>
  )
}

export default App
