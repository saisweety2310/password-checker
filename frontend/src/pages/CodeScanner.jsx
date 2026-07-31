import React, { useState } from 'react';
import { useAuth, API_BASE } from '../context/AuthContext';
import ThreatMeter from '../components/ThreatMeter';
import { Code, AlertCircle, ShieldAlert, Download, Cpu, RefreshCw, CheckCircle2 } from 'lucide-react';

const CodeScanner = () => {
  const { token } = useAuth();
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('python');
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleScan = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${API_BASE}/scans/code`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ code, language })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Code auditing failed');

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
        a.download = `cybershield_code_audit_${result.id.substring(0, 8)}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const languagesList = [
    { value: 'python', label: 'Python' },
    { value: 'javascript', label: 'JavaScript' },
    { value: 'java', label: 'Java' },
    { value: 'cpp', label: 'C++' },
    { value: 'php', label: 'PHP' },
  ];

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <Code className="h-6 w-6 text-emerald-400" />
            <span>SECURE CODE AUDITOR</span>
          </h2>
          <p className="text-sm text-slate-400">Scan scripts and libraries for SQL Injection, XSS inputs, weak hashes, and secret keys exposure.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Panel (Col span 2) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-widest text-emerald-400">Source Code Ingestion</h3>
              
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xs text-emerald-400 font-mono tracking-wider outline-none"
              >
                {languagesList.map((lang) => (
                  <option key={lang.value} value={lang.value}>{lang.label}</option>
                ))}
              </select>
            </div>
            
            <form onSubmit={handleScan} className="space-y-4">
              <div>
                <textarea
                  rows="14"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={`// Paste your ${language} source code snippet here...\ne.g. query = "SELECT * FROM users WHERE user_id='" + id + "'"`}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-3 text-sm text-slate-300 placeholder-slate-700 outline-none transition-all duration-200 font-mono leading-relaxed"
                  required
                />
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-slate-500">
                  Static rules compile automatically before secure AI suggestions load.
                </span>
                <button
                  type="submit"
                  disabled={loading}
                  className="py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm tracking-wide transition-all shadow-[0_0_20px_rgba(16,185,129,0.15)] disabled:opacity-50 flex items-center space-x-2"
                >
                  <Cpu className="h-4 w-4" />
                  <span>{loading ? 'Analyzing AST Nodes...' : 'Audit Source Code'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Results Panel */}
        <div className="space-y-6">
          {loading && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden h-[420px] flex flex-col justify-center items-center">
              <div className="scanline-effect"></div>
              <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-xs font-mono text-slate-400 uppercase tracking-widest text-center">Parsing code abstract syntax trees & scanning rules...</p>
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
              <ThreatMeter score={result.score} label="Vulnerability Risk Index" inverse={true} />

              {/* Assessment Stats details */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">Audit Summary</h4>
                  <button
                    onClick={handleDownloadReport}
                    className="p-1.5 bg-slate-800 border border-slate-700 hover:border-slate-600 rounded text-slate-300 hover:text-white flex items-center space-x-1.5 text-xs font-bold transition-all"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Report</span>
                  </button>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">Lines Audited</span>
                    <span className="text-slate-300 font-mono font-semibold">{result.metadata.line_count}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">Defects Found</span>
                    <span className="text-slate-300 font-mono font-bold text-rose-400">{result.metadata.findings_count}</span>
                  </div>

                  <div>
                    <span className="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-2">Vulnerability Targets</span>
                    <div className="space-y-2">
                      {result.findings.map((f, i) => (
                        <div key={i} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-xs">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-200">{f.name}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              f.severity === 'Critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                              f.severity === 'High' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                              'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}>
                              {f.severity.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono">Line {f.line}: "{f.matched_code}"</p>
                          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{f.description}</p>
                          <p className="text-[10px] text-emerald-400 font-mono mt-1">✔ Fix: {f.fix}</p>
                        </div>
                      ))}
                      {result.findings.length === 0 && (
                        <div className="flex items-center space-x-2 text-xs text-emerald-400 font-semibold mt-1">
                          <CheckCircle2 className="h-4.5 w-4.5" />
                          <span>No static analysis vulnerabilities flagged.</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* AI explanations box */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4">Gemini Secure Code Refactoring</h4>
                <div className="prose prose-invert max-w-none text-xs text-slate-300 leading-relaxed font-light space-y-4">
                  {result.ai_explanation.split('\n').map((line, idx) => {
                    if (line.trim().startsWith('####') || line.trim().startsWith('###') || line.trim().startsWith('**')) {
                      return <p key={idx} className="font-bold text-white mt-3 uppercase tracking-wider">{line.replace(/#|\*/g, '').trim()}</p>;
                    }
                    if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
                      return <li key={idx} className="ml-4 list-disc text-slate-400 mt-1">{line.replace(/•|-/g, '').trim()}</li>;
                    }
                    if (line.trim().startsWith('```')) {
                      // We could parse code blocks beautifully, or print them as monospaced blocks
                      return null; // hide raw ticks
                    }
                    // If line matches standard code styling block
                    const isCodeLine = line.startsWith('    ') || line.startsWith('\t') || line.includes('import ') || line.includes('def ') || line.includes('function ') || line.includes('<?php');
                    if (isCodeLine) {
                      return <pre key={idx} className="bg-slate-950 p-2 rounded border border-slate-800 font-mono text-[10px] text-emerald-400 overflow-x-auto">{line}</pre>;
                    }
                    return <p key={idx}>{line}</p>;
                  })}
                </div>
              </div>
            </div>
          )}

          {!loading && !result && !error && (
            <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-8 text-center h-80 flex flex-col justify-center items-center">
              <Code className="h-8 w-8 text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-400">Idle Alert Status</p>
              <p className="text-xs text-slate-500 max-w-xs mt-1">Submit script payloads in the sandbox code container to verify secure practices.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CodeScanner;
