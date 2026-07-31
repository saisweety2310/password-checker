import React, { useState } from 'react';
import { useAuth, API_BASE } from '../context/AuthContext';
import ThreatMeter from '../components/ThreatMeter';
import { Globe, AlertCircle, ShieldAlert, Download, Eye } from 'lucide-react';

const URLScanner = () => {
  const { token } = useAuth();
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setLoading(true);
    setResult(null);
    setError(null);

    const cleanUrl = urlInput.trim();

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${API_BASE}/scans/url`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ url: cleanUrl })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'URL Scan failed');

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
        a.download = `cybershield_url_report_${result.id.substring(0, 8)}.pdf`;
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
            <Globe className="h-6 w-6 text-emerald-400" />
            <span>URL SECURITY SCANNER</span>
          </h2>
          <p className="text-sm text-slate-400">Scan domains for phishing redirects, SSL encryption levels, blacklist matches, and domain age logs.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-emerald-400">Domain Audit Protocol</h3>
            
            <form onSubmit={handleScan} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Web Address (URL)</label>
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="e.g. http://paypal-credential-support.org or https://google.com"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-3 text-sm text-slate-300 placeholder-slate-700 outline-none transition-all duration-200"
                  required
                />
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-slate-500">Heuristic check runs in isolation before query routing.</span>
                <button
                  type="submit"
                  disabled={loading}
                  className="py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm tracking-wide transition-all shadow-[0_0_20px_rgba(16,185,129,0.15)] disabled:opacity-50"
                >
                  {loading ? 'Initializing Web Scan...' : 'Audit Target Domain'}
                </button>
              </div>
            </form>
          </div>

          {/* Educational Guidelines */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center space-x-2">
              <Eye className="h-4 w-4 text-emerald-400" />
              <span>How Phishing domains operate:</span>
            </h3>
            <div className="space-y-3.5 text-xs text-slate-400 leading-relaxed font-light">
              <p>
                <strong className="text-slate-300">Homoglyph Spoofing:</strong> Attackers register unicode domain characters that mimic alphabetic letters (e.g. replacing 'o' with Cyrillic 'о').
              </p>
              <p>
                <strong className="text-slate-300">Open Redirection:</strong> Legitimate web domains containing hidden parameter redirects (`?next=http://malicious-domain.com`) bypass firewall blockers.
              </p>
              <p>
                <strong className="text-slate-300">Domain Aging:</strong> Phishing campaigns use newly registered domains (usually &lt; 30 days) to avoid web-crawler blacklist categorization.
              </p>
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div className="space-y-6">
          {loading && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden h-96 flex flex-col justify-center items-center">
              <div className="scanline-effect"></div>
              <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-xs font-mono text-slate-400 uppercase tracking-widest">Parsing DNS records & checking certificates...</p>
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
              <ThreatMeter score={result.score} label="URL Risk Index" inverse={true} />

              {/* Assessment stats details */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">Domain Certificates</h4>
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
                    <span className="text-slate-500 font-semibold font-mono">Domain Age</span>
                    <span className="text-slate-300 font-mono font-semibold">{result.metadata.domain_age_days} Days</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">SSL Encryption</span>
                    <span className={`font-mono font-bold ${result.metadata.is_https ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {result.metadata.is_https ? 'HTTPS ACTIVE' : 'HTTP PLAIN'}
                    </span>
                  </div>

                  <div>
                    <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-2">Flagged Anomaly Triggers</span>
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
                <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4">Gemini Safety Breakdown</h4>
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
              <Globe className="h-8 w-8 text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-400">Idle Alert Status</p>
              <p className="text-xs text-slate-500 max-w-xs mt-1">Submit web domains in the auditor panel to test credentials integrity.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default URLScanner;
