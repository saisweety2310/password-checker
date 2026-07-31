import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth, API_BASE } from '../context/AuthContext';
import { 
  ShieldAlert, 
  Activity, 
  Layers, 
  ArrowUpRight, 
  Clock, 
  Download,
  AlertTriangle,
  CheckCircle,
  FileText
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

const Dashboard = () => {
  const { token } = useAuth();
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        
        const [sumRes, trendRes] = await Promise.all([
          fetch(`${API_BASE}/dashboard/summary`, { headers }),
          fetch(`${API_BASE}/dashboard/trends`, { headers })
        ]);
        
        if (sumRes.ok && trendRes.ok) {
          const sumData = await sumRes.json();
          const trendData = await trendRes.json();
          setSummary(sumData);
          setTrends(trendData);
        }
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, [token]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-cyber-bg">
        <div className="text-center space-y-4">
          <div className="inline-block w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-mono text-sm tracking-wider">BOOTING THREAT INTEL DASHBOARD...</p>
        </div>
      </div>
    );
  }

  // Set colors for the pie chart
  const PIE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#8B5CF6'];
  const pieData = summary ? Object.keys(summary.scans_by_type).map(key => ({
    name: key.toUpperCase(),
    value: summary.scans_by_type[key]
  })).filter(item => item.value > 0) : [];

  const handleDownloadReport = async (scanId) => {
    try {
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
      const response = await fetch(`${API_BASE}/reports/download/${scanId}`, { headers });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cybershield_report_${scanId.substring(0, 8)}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        alert("Failed to download PDF report. Ensure you own this scan.");
      }
    } catch (err) {
      console.error("Report download failed:", err);
    }
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen">
      {/* Page Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">THREAT INTEL CENTER</h2>
          <p className="text-sm text-slate-400">System overview, AI analysis indexes, and active vulnerabilities.</p>
        </div>
        <div className="flex items-center space-x-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>CYBER COMMAND SYSTEM LINKED</span>
        </div>
      </div>

      {/* Metrics Banner Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {/* Metric 1: Total Scans */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Scans Executed</p>
              <h3 className="text-3xl font-extrabold text-white mt-2">{summary?.total_scans}</h3>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-400">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center space-x-1.5 text-xs text-slate-400">
            <span className="text-emerald-400 font-bold">100%</span>
            <span>coverage tracked locally</span>
          </div>
        </div>

        {/* Metric 2: High Risk */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">High Risk Alerts</p>
              <h3 className="text-3xl font-extrabold text-rose-500 mt-2">{summary?.high_risk_alerts}</h3>
            </div>
            <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20 text-rose-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center space-x-1.5 text-xs text-rose-400 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Needs immediate quarantine actions</span>
          </div>
        </div>

        {/* Metric 3: Medium Risk */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Warning Alerts</p>
              <h3 className="text-3xl font-extrabold text-amber-500 mt-2">{summary?.medium_risk_alerts}</h3>
            </div>
            <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-400">
              <Layers className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center space-x-1.5 text-xs text-amber-400 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Config settings audits recommended</span>
          </div>
        </div>

        {/* Metric 4: Safe */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Secure Audit Hits</p>
              <h3 className="text-3xl font-extrabold text-emerald-500 mt-2">{summary?.low_risk_alerts}</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-400">
              <CheckCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center space-x-1.5 text-xs text-slate-400">
            <span className="text-emerald-400 font-bold">100%</span>
            <span>safe check ratio matches standards</span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Trend Area Chart (Col span 2) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-base font-bold text-white">Threat Assessment Timeline</h3>
              <p className="text-xs text-slate-500">Chronological analysis of incoming scans vs security incidents.</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorAttacks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#1E293B', borderRadius: '12px', fontSize: '12px', color: '#FFF' }}
                />
                <Area type="monotone" name="Total Scans" dataKey="scans" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorRisk)" />
                <Area type="monotone" name="Incidents Found" dataKey="attacks" stroke="#EF4444" strokeWidth={2} fillOpacity={1} fill="url(#colorAttacks)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Scan Types Pie Chart (Col span 1) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white mb-1">Threat Vectors</h3>
            <p className="text-xs text-slate-500 mb-6">Distribution of audits across scanner plugins.</p>
          </div>
          <div className="h-48 flex justify-center items-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0F172A', borderColor: '#1E293B', borderRadius: '12px', fontSize: '11px', color: '#FFF' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-500">No scanner statistics registered.</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {pieData.map((item, index) => (
              <div key={item.name} className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}></span>
                <span className="text-[10px] text-slate-400 font-mono font-medium truncate">{item.name} ({item.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Threats Log & Scanners Launchpad */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Scans Log Table */}
        <div className="xl:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-base font-bold text-white">Security Scan Audit Logs</h3>
              <p className="text-xs text-slate-500">List of recent files, text snippets, and URLs scanned.</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 text-xs font-mono font-bold uppercase">
                  <th className="pb-3">Scan Type</th>
                  <th className="pb-3">Details / Input Summary</th>
                  <th className="pb-3 text-center">Threat Level</th>
                  <th className="pb-3 text-center">Risk Index</th>
                  <th className="pb-3 text-right">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {summary?.recent_scans.map((scan) => {
                  const getThreatBadge = (level) => {
                    switch (level) {
                      case 'CRITICAL':
                      case 'HIGH':
                        return <span className="inline-block text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">HIGH</span>;
                      case 'MEDIUM':
                        return <span className="inline-block text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">MEDIUM</span>;
                      default:
                        return <span className="inline-block text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">LOW</span>;
                    }
                  };

                  return (
                    <tr key={scan.id} className="hover:bg-slate-800/10 group transition-all">
                      <td className="py-4 font-mono text-xs font-bold text-slate-300 uppercase">{scan.scan_type}</td>
                      <td className="py-4 text-slate-400 font-medium truncate max-w-xs">{scan.input_summary}</td>
                      <td className="py-4 text-center">{getThreatBadge(scan.threat_level)}</td>
                      <td className="py-4 text-center font-mono font-bold text-slate-300">{scan.score}%</td>
                      <td className="py-4 text-right">
                        <button
                          onClick={() => handleDownloadReport(scan.id)}
                          className="p-1.5 bg-slate-800 group-hover:bg-slate-700 text-slate-400 group-hover:text-white rounded-lg border border-slate-700/60 hover:border-slate-500 transition-all duration-150"
                          title="Download PDF Report"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {(!summary || summary.recent_scans.length === 0) && (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-500 text-xs font-medium">No recent logs registered. Perform scans to populate log list.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Rapid Actions Launchpad */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white mb-1">Threat Sandbox</h3>
            <p className="text-xs text-slate-500 mb-6">Launch individual analyzers to parse payloads.</p>
            
            <div className="space-y-3">
              <NavLink to="/phishing" className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/40 hover:bg-slate-800/50 border border-slate-800/80 hover:border-slate-700 text-slate-300 hover:text-white group transition-all duration-200">
                <span className="text-sm font-semibold">Email Phishing Check</span>
                <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </NavLink>
              
              <NavLink to="/url" className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/40 hover:bg-slate-800/50 border border-slate-800/80 hover:border-slate-700 text-slate-300 hover:text-white group transition-all duration-200">
                <span className="text-sm font-semibold">URL Domain Safety Scan</span>
                <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </NavLink>
              
              <NavLink to="/password" className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/40 hover:bg-slate-800/50 border border-slate-800/80 hover:border-slate-700 text-slate-300 hover:text-white group transition-all duration-200">
                <span className="text-sm font-semibold">Password Entropy Auditor</span>
                <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </NavLink>
              
              <NavLink to="/code" className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950/40 hover:bg-slate-800/50 border border-slate-800/80 hover:border-slate-700 text-slate-300 hover:text-white group transition-all duration-200">
                <span className="text-sm font-semibold">Static Code Scanner</span>
                <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </NavLink>
            </div>
          </div>
          
          <div className="mt-8 p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl flex items-center space-x-3 text-slate-400">
            <Clock className="h-5 w-5 text-emerald-400 shrink-0" />
            <span className="text-[11px] leading-normal">
              For organization access dashboards, configure custom MongoDB streams to enable SIEM hooks.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
