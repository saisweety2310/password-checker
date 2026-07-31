import React, { useState } from 'react';
import { useAuth, API_BASE } from '../context/AuthContext';
import ThreatMeter from '../components/ThreatMeter';
import { Mail, Upload, AlertCircle, CheckCircle2, ShieldAlert, Download, AlertTriangle } from 'lucide-react';

const PhishingDetector = () => {
  const { token } = useAuth();
  const [content, setContent] = useState('');
  const [sender, setSender] = useState('');
  const [file, setFile] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleScanText = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${API_BASE}/scans/phishing/text`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ content, sender: sender || null })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Analysis failed');

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleScanFile = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (sender) formData.append('sender', sender);

      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${API_BASE}/scans/phishing/file`, {
        method: 'POST',
        headers,
        body: formData
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'File upload analysis failed');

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
        a.download = `cybershield_phishing_report_${result.id.substring(0, 8)}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (err) {
      console.error("PDF download failed:", err);
    }
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <Mail className="h-6 w-6 text-emerald-400" />
            <span>PHISHING EMAIL DETECTOR</span>
          </h2>
          <p className="text-sm text-slate-400">Assess messages for panic language, malicious links, and spoofs using Gemini AI.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Panel (Col span 2) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Text Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-emerald-400">Copy-Paste Analysis Protocol</h3>
            
            <form onSubmit={handleScanText} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Sender Address (Optional)</label>
                  <input
                    type="text"
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    placeholder="e.g. security-team@paypal-support.org"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-3 text-sm text-slate-300 placeholder-slate-700 outline-none transition-all duration-200"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Email Headers & Body Content</label>
                <textarea
                  rows="6"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste raw email string content, including headers if available, or body sentences..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-3 text-sm text-slate-300 placeholder-slate-700 outline-none transition-all duration-200 font-mono"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm tracking-wide transition-all shadow-[0_0_20px_rgba(16,185,129,0.15)] disabled:opacity-50"
              >
                {loading ? 'Executing Scan...' : 'Analyze Message Payload'}
              </button>
            </form>
          </div>

          {/* File Upload Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-emerald-400">File Ingestion Protocol</h3>
            
            <form onSubmit={handleScanFile} className="space-y-4">
              <div className="border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-2xl p-6 text-center transition-all bg-slate-950/20 relative group">
                <input
                  type="file"
                  accept=".txt,.eml,.msg"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="h-8 w-8 text-slate-500 mx-auto mb-2 group-hover:text-emerald-400 transition-colors" />
                <p className="text-sm text-slate-300 font-semibold">
                  {file ? file.name : 'Select or drop EML / TXT email file'}
                </p>
                <p className="text-xs text-slate-600 mt-1">Supports standard ASCII format files up to 2MB</p>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-slate-500">File must not contain proprietary binary encryption.</span>
                <button
                  type="submit"
                  disabled={loading || !file}
                  className="py-3 px-6 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-bold text-sm tracking-wide transition-all disabled:opacity-50"
                >
                  Scan Uploaded Payload
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Results Panel */}
        <div className="space-y-6">
          {loading && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden h-96 flex flex-col justify-center items-center">
              <div className="scanline-effect"></div>
              <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-xs font-mono text-slate-400 uppercase tracking-widest">Running static & heuristic parser...</p>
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
              <ThreatMeter score={result.score} label="Phishing Threat Index" inverse={true} />

              {/* Assessment summary details */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">Trigger Indicators</h4>
                  <button
                    onClick={handleDownloadReport}
                    className="p-1.5 bg-slate-800 border border-slate-700 hover:border-slate-600 rounded text-slate-300 hover:text-white flex items-center space-x-1.5 text-xs font-bold transition-all"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Report</span>
                  </button>
                </div>
                
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs pb-2.5 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold">Active Hyperlinks</span>
                    <span className="text-slate-300 font-mono font-semibold">{result.metadata.links_count}</span>
                  </div>
                  
                  <div>
                    <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-2">Heuristic Red Flags</span>
                    <div className="space-y-1.5">
                      {result.reasons.map((r, i) => (
                        <div key={i} className="flex items-start space-x-2 text-xs text-rose-400 font-medium">
                          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* AI explanations box */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4">Gemini AI Explanations</h4>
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
              <Mail className="h-8 w-8 text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-400">Idle Alert Status</p>
              <p className="text-xs text-slate-500 max-w-xs mt-1">Submit email content in the protocols form to initiate dynamic assessments.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PhishingDetector;
