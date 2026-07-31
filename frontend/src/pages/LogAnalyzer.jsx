import React, { useState } from 'react';
import { useAuth, API_BASE } from '../context/AuthContext';
import ThreatMeter from '../components/ThreatMeter';
import { FileText, Upload, AlertCircle, ShieldAlert, Download, Activity, ShieldCheck, HelpCircle } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

const LogAnalyzer = () => {
  const { token } = useAuth();
  const [file, setFile] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleScan = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${API_BASE}/scans/logs`, {
        method: 'POST',
        headers,
        body: formData
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Log analysis failed');

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!result) return;
    try {
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
      const response = await fetch(`${API_BASE}/reports/download/${result.id}`, { headers });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cybershield_log_report_${result.id.substring(0, 8)}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <FileText className="h-6 w-6 text-emerald-400" />
            <span>SERVER LOG SECURITY ANALYZER</span>
          </h2>
          <p className="text-sm text-slate-400">Scan Apache, Nginx, or syslog files to detect brute-force ssh logins, IP volumetric spikes, and exploit probes.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Ingestion Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-emerald-400">Logs Ingestion Protocol</h3>
            
            <form onSubmit={handleScan} className="space-y-4">
              <div className="border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-2xl p-8 text-center transition-all bg-slate-950/20 relative group">
                <input
                  type="file"
                  accept=".log,.txt"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="h-10 w-10 text-slate-500 mx-auto mb-2 group-hover:text-emerald-400 transition-colors" />
                <p className="text-sm text-slate-300 font-semibold">
                  {file ? file.name : 'Ingest server access.log or syslog files'}
                </p>
                <p className="text-xs text-slate-600 mt-1">Supports Apache combined format or syslog lines</p>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-slate-500">
                  Logs parsed line-by-line using regular expression matching matrices.
                </span>
                <button
                  type="submit"
                  disabled={loading || !file}
                  className="py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm tracking-wide transition-all shadow-[0_0_20px_rgba(16,185,129,0.15)] disabled:opacity-50"
                >
                  {loading ? 'Compiling Log Maps...' : 'Analyze Log Payload'}
                </button>
              </div>
            </form>
          </div>

          {/* Timeline visualization */}
          {result && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 animate-fadeIn">
              <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-slate-400 flex items-center space-x-2">
                <Activity className="h-4.5 w-4.5 text-emerald-400" />
                <span>Volumetric Timeline Trend</span>
              </h3>
              
              <div className="h-56">
                {result.analysis_data.timeline.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={result.analysis_data.timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorReqs" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#00F0FF" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="time" stroke="#475569" fontSize={8} tickLine={false} />
                      <YAxis stroke="#475569" fontSize={8} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#1E293B', borderRadius: '12px', fontSize: '11px', color: '#FFF' }} />
                      <Area type="monotone" name="Requests" dataKey="requests" stroke="#00F0FF" strokeWidth={2} fillOpacity={1} fill="url(#colorReqs)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-xs text-slate-500 text-center py-20">Timeline trends require timestamps in logs.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className="space-y-6">
          {loading && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden h-96 flex flex-col justify-center items-center">
              <div className="scanline-effect"></div>
              <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-xs font-mono text-slate-400 uppercase tracking-widest text-center">Parsing records & verifying security heuristics...</p>
            </div>
          )}

          {error && (
            <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-6 flex items-start space-x-3 text-rose-400">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold uppercase tracking-wider mb-1">Scan Failure</h4>
                <p className="text-xs leading-normal">{error}</p>
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-6 animate-fadeIn">
              {/* Threat Dial */}
              <ThreatMeter score={result.score} label="Log Threat Level Index" inverse={true} />

              {/* Stats details */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">Assessment Metrics</h4>
                  <button
                    onClick={handleDownloadReport}
                    className="p-1.5 bg-slate-800 border border-slate-700 hover:border-slate-600 rounded text-slate-300 hover:text-white flex items-center space-x-1.5 text-xs font-bold transition-all"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Report</span>
                  </button>
                </div>
                
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">Lines Scanned</span>
                    <span className="text-slate-300 font-mono font-semibold">{result.metadata.total_requests}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">Failed Logins</span>
                    <span className="text-slate-300 font-mono font-bold text-amber-500">{result.metadata.failed_logins}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">Quarantined IPs</span>
                    <span className="text-slate-300 font-mono font-bold text-rose-500">{result.metadata.flagged_ips}</span>
                  </div>

                  <div>
                    <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-2">SOC Threat Alerts</span>
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {result.analysis_data.alerts.map((a, i) => (
                        <div key={i} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-xs leading-normal">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-200">{a.type}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              a.severity === 'Critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                              a.severity === 'High' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                              'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}>
                              {a.severity.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono">Source IP: {a.ip} | {a.timestamp.split(' ')[0]}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{a.description}</p>
                        </div>
                      ))}
                      {result.analysis_data.alerts.length === 0 && (
                        <div className="flex items-center space-x-2 text-xs text-emerald-400 font-semibold mt-1">
                          <ShieldCheck className="h-4.5 w-4.5" />
                          <span>No anomalous network threat profiles matched.</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* AI SOC executive summary */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4">Gemini SOC Briefing</h4>
                <div className="prose prose-invert max-w-none text-xs text-slate-300 leading-relaxed font-light space-y-4">
                  {result.ai_explanation.split('\n').map((line, idx) => {
                    if (line.trim().startsWith('####') || line.trim().startsWith('###') || line.trim().startsWith('**')) {
                      return <p key={idx} className="font-bold text-white mt-3 uppercase tracking-wider">{line.replace(/#|\*/g, '').trim()}</p>;
                    }
                    if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
                      return <li key={idx} className="ml-4 list-disc text-slate-400 mt-1">{line.replace(/•|-/g, '').trim()}</li>;
                    }
                    return <p key={idx}>{line}</p>;
                  })}
                </div>
              </div>
            </div>
          )}

          {!loading && !result && !error && (
            <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-8 text-center h-80 flex flex-col justify-center items-center">
              <FileText className="h-8 w-8 text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-400">Idle Alert Status</p>
              <p className="text-xs text-slate-500 max-w-xs mt-1">Ingest log payloads in the parser protocol box to screen network logs.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LogAnalyzer;
