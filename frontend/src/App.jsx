import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Cpu, HardDrive, MemoryStick, RefreshCw, ShieldAlert, ShieldCheck, Server, Monitor, Wifi, Clock3 } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const API = 'http://127.0.0.1:5000/api';
const fmtBytes = (n = 0) => { if (!n) return '0 MB'; const units = ['B', 'KB', 'MB', 'GB', 'TB']; const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), 4); return `${(n / 1024 ** i).toFixed(i > 1 ? 1 : 0)} ${units[i]}`; };
const shortTime = (s) => s ? new Date(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--';

function MetricCard({ title, value, sub, icon: Icon, tone }) { return <div className="metric-card"><div className="metric-top"><span>{title}</span><span className={`icon-wrap ${tone}`}><Icon size={18} /></span></div><div className="metric-value">{value}</div><div className="metric-sub">{sub}</div></div>; }
function Progress({ value }) { return <div className="progress"><div style={{ width: `${Math.min(value || 0, 100)}%` }} /></div>; }

export default function App() {
  const [metrics, setMetrics] = useState(null);
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      setBusy(true);
      const [m, h, a, p] = await Promise.all([fetch(`${API}/metrics`), fetch(`${API}/history`), fetch(`${API}/alerts`), fetch(`${API}/processes`)]);
      if (![m, h, a, p].every(r => r.ok)) throw new Error('Backend returned an error.');
      const [md, hd, ad, pd] = await Promise.all([m.json(), h.json(), a.json(), p.json()]);
      setMetrics(md); setHistory(hd); setAlerts(ad); setProcesses(pd); setLastUpdated(new Date()); setError('');
    } catch (e) { setError('Cannot connect to the KernelWatch backend. Start Flask on port 5000.'); }
    finally { setBusy(false); }
  }
  useEffect(() => { refresh(); const id = setInterval(refresh, 3000); return () => clearInterval(id); }, []);

  const chartData = useMemo(() => history.map(x => ({ ...x, time: shortTime(x.timestamp) })), [history]);
  const leakCount = alerts.length;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={23} /></div><div><b>KernelWatch</b><small>RESOURCE INTELLIGENCE</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <div className="nav-item active"><Monitor size={17} /> Overview</div>
      <div className="nav-item"><Cpu size={17} /> System metrics</div>
      <div className="nav-item"><Server size={17} /> Processes</div>
      <div className="nav-item"><ShieldAlert size={17} /> Leak detection <span className="nav-count">{leakCount}</span></div>
      <div className="sidebar-bottom"><div className="online-dot" /> Local machine connected <small>Monitoring runs on this computer</small></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><div className="eyebrow">OPERATING SYSTEM MONITOR</div><h1>System Overview</h1><p>Monitor resource utilization and identify unusual memory growth.</p></div><button className="refresh-btn" onClick={refresh} disabled={busy}><RefreshCw size={15} className={busy ? 'spin' : ''} /> Refresh</button></header>
      {error && <div className="error-banner">{error} <span>Check the backend terminal.</span></div>}
      <div className="status-strip"><div><span className="status-dot" /> LIVE MONITORING</div><span><Clock3 size={14} /> Updated {lastUpdated ? lastUpdated.toLocaleTimeString() : 'waiting for data'}</span><span><Wifi size={14} /> Polling every 3 seconds</span></div>
      <section className="metric-grid">
        <MetricCard title="CPU UTILIZATION" value={`${metrics?.cpu_percent?.toFixed(1) ?? '--'}%`} sub={`${metrics?.cpu_count ?? '--'} logical cores`} icon={Cpu} tone="blue" />
        <MetricCard title="MEMORY USAGE" value={`${metrics?.memory?.percent?.toFixed(1) ?? '--'}%`} sub={`${fmtBytes(metrics?.memory?.used)} of ${fmtBytes(metrics?.memory?.total)}`} icon={MemoryStick} tone="violet" />
        <MetricCard title="DISK UTILIZATION" value={`${metrics?.disk?.percent?.toFixed(1) ?? '--'}%`} sub={`${fmtBytes(metrics?.disk?.free)} available`} icon={HardDrive} tone="amber" />
        <MetricCard title="RUNNING PROCESSES" value={metrics?.process_count ?? '--'} sub="Processes detected" icon={Server} tone="green" />
      </section>
      <section className="content-grid">
        <div className="panel chart-panel"><div className="panel-heading"><div><h2>Resource utilization</h2><p>Recent CPU, RAM and disk usage</p></div><span className="live-pill">● LIVE</span></div>
          <div className="chart-legend"><span><i className="cpu-key" /> CPU</span><span><i className="ram-key" /> RAM</span><span><i className="disk-key" /> Disk</span></div>
          <div className="chart-area">{chartData.length > 1 ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="cpuFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#56a8ff" stopOpacity={.25} /><stop offset="95%" stopColor="#56a8ff" stopOpacity={0} /></linearGradient><linearGradient id="ramFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a78bfa" stopOpacity={.2} /><stop offset="95%" stopColor="#a78bfa" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#202b3c" strokeDasharray="3 5" /><XAxis dataKey="time" tick={{ fill: '#8290a5', fontSize: 10 }} minTickGap={28} /><YAxis domain={[0, 100]} tick={{ fill: '#8290a5', fontSize: 10 }} /><Tooltip contentStyle={{ background: '#101a2a', border: '1px solid #29364a', borderRadius: 10, color: '#e9f0fb' }} /><Area type="monotone" dataKey="cpu" name="CPU" stroke="#56a8ff" fill="url(#cpuFill)" strokeWidth={2} isAnimationActive={false} /><Area type="monotone" dataKey="ram" name="RAM" stroke="#a78bfa" fill="url(#ramFill)" strokeWidth={2} isAnimationActive={false} /><Area type="monotone" dataKey="disk" name="Disk" stroke="#f5b85c" fill="transparent" strokeWidth={1.5} isAnimationActive={false} /></AreaChart></ResponsiveContainer> : <div className="empty-chart">Collecting monitoring samples…</div>}</div>
        </div>
        <div className="panel health-panel"><div className="panel-heading"><div><h2>System health</h2><p>Current resource snapshot</p></div><ShieldCheck size={19} color="#55d6a3" /></div>
          {[['Memory', metrics?.memory?.percent, 'Used memory'], ['Swap', metrics?.swap?.percent, 'Virtual memory'], ['Disk', metrics?.disk?.percent, 'Storage usage']].map(([name, val, desc]) => <div className="health-row" key={name}><div className="health-label"><b>{name}</b><strong>{val == null ? '--' : `${val.toFixed(1)}%`}</strong></div><Progress value={val} /><small>{desc}</small></div>)}
          <div className="system-info"><div><span>Hostname</span><b>{metrics?.hostname || '--'}</b></div><div><span>Operating system</span><b>{metrics?.system || '--'}</b></div></div>
        </div>
      </section>
      <section className="content-grid lower-grid">
        <div className="panel process-panel"><div className="panel-heading"><div><h2>Top memory-consuming processes</h2><p>Sorted by resident memory usage (RSS)</p></div><span className="count-tag">TOP 8</span></div>
          <div className="table-wrap"><table><thead><tr><th>PROCESS</th><th>PID</th><th>MEMORY</th><th>CPU</th><th>STATUS</th></tr></thead><tbody>{(metrics?.top_processes || []).map(p => <tr key={p.pid}><td className="process-name">{p.name}</td><td>{p.pid}</td><td>{fmtBytes(p.memory_bytes)}</td><td>{Number(p.cpu_percent).toFixed(1)}%</td><td><span className="process-status">{p.status}</span></td></tr>)}</tbody></table>{!metrics?.top_processes?.length && <div className="empty-table">Waiting for process data…</div>}</div>
        </div>
        <div className="panel alerts-panel"><div className="panel-heading"><div><h2>Leak detection alerts</h2><p>Potential sustained memory growth</p></div><span className="count-tag">{alerts.length} TOTAL</span></div>
          {alerts.length ? <div className="alert-list">{alerts.slice(0, 5).map(a => <div className="alert-item" key={a.id}><span className="alert-icon"><ShieldAlert size={16} /></span><div><b>{a.process} · PID {a.pid}</b><p>{a.message}</p><small>{shortTime(a.timestamp)}</small></div></div>)}</div> : <div className="no-alerts"><ShieldCheck size={25} /><b>No potential leaks detected</b><span>Monitoring for sustained memory growth.</span></div>}
        </div>
      </section>
      <footer>KernelWatch v1.0 <span>Educational OS mini project · Memory growth alerts are heuristic, not definitive diagnosis.</span></footer>
    </main>
  </div>;
}
