import React, { useState, useEffect } from 'react';
import { useAuth, API_BASE } from '../context/AuthContext';
import ThreatMeter from '../components/ThreatMeter';
import { Key, Eye, EyeOff, ShieldAlert, CheckCircle2, AlertTriangle, Info, Clock, Download } from 'lucide-react';

const PasswordChecker = () => {
  const { token } = useAuth();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [logSaved, setLogSaved] = useState(false);
  const [scanRecordId, setScanRecordId] = useState(null);

  // We perform offline calculation for instant UI responsiveness
  useEffect(() => {
    if (!password) {
      setAnalysis(null);
      setLogSaved(false);
      setScanRecordId(null);
      return;
    }

    // Heuristics mimicking backend for instant feedback
    const len = password.length;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /\d/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);

    let pool = 0;
    if (hasLower) pool += 26;
    if (hasUpper) pool += 26;
    if (hasDigit) pool += 10;
    if (hasSymbol) pool += 33;
    if (pool === 0) pool = 1;

    const entropy = len * Math.log2(pool);
    
    // Quick dictionary simulation
    const dictWords = ["password", "123456", "qwerty", "admin", "welcome", "letmein", "hello"];
    let inDict = false;
    for (let word of dictWords) {
      if (password.toLowerCase().includes(word)) {
        inDict = true;
        break;
      }
    }

    let effectiveEntropy = entropy;
    if (inDict) effectiveEntropy = Math.max(effectiveEntropy - 30, 10);

    let strength = "Weak";
    let score = 0;
    if (len > 0) {
      if (effectiveEntropy < 30) {
        strength = "Weak";
        score = Math.min(Math.round(effectiveEntropy * 1.3), 35);
      } else if (effectiveEntropy < 55) {
        strength = "Medium";
        score = Math.round(35 + (effectiveEntropy - 30) * 1.2);
      } else if (effectiveEntropy < 80) {
        strength = "Strong";
        score = Math.round(65 + (effectiveEntropy - 55) * 1.0);
      } else {
        strength = "Very Strong";
        score = Math.min(Math.round(90 + (effectiveEntropy - 80) * 0.4), 100);
      }
    }

    const guesses = Math.pow(2, entropy - 1);
    const onlineSec = inDict ? 10 : guesses / 100;
    const offlineSec = inDict ? 0.001 : guesses / 1e10;

    const formatCrackTime = (sec) => {
      if (sec <= 0.001) return "Instant";
      if (sec < 1) return "Under a second";
      if (sec < 60) return `${Math.round(sec)} seconds`;
      if (sec < 3600) return `${Math.round(sec/60)} minutes`;
      if (sec < 86400) return `${Math.round(sec/3600)} hours`;
      if (sec < 31536000) return `${Math.round(sec/86400)} days`;
      if (sec < 31536000 * 1000) return `${Math.round(sec/31536000)} years`;
      return "Billion years";
    };

    setAnalysis({
      length: len,
      entropy_bits: Math.round(entropy * 100) / 100,
      strength,
      score,
      in_dictionary: inDict,
      has_upper: hasUpper,
      has_lower: hasLower,
      has_digit: hasDigit,
      has_symbol: hasSymbol,
      crack_time_online: formatCrackTime(onlineSec),
      crack_time_offline: formatCrackTime(offlineSec)
    });
    setLogSaved(false);
  }, [password]);

  const handleSaveLog = async () => {
    if (!password) return;
    setLoading(true);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${API_BASE}/scans/password`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ password })
      });

      if (response.ok) {
        const data = await response.json();
        setLogSaved(true);
        setScanRecordId(data.scan_record.id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!scanRecordId) return;
    try {
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
      const response = await fetch(`${API_BASE}/reports/download/${scanRecordId}`, { headers });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cybershield_password_audit_${scanRecordId.substring(0, 8)}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getStrengthColor = (str) => {
    switch (str) {
      case 'Very Strong': return 'text-emerald-400';
      case 'Strong': return 'text-emerald-500';
      case 'Medium': return 'text-amber-500';
      default: return 'text-rose-500';
    }
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <Key className="h-6 w-6 text-emerald-400" />
            <span>PASSWORD ENTROPY ANALYZER</span>
          </h2>
          <p className="text-sm text-slate-400">Evaluate credentials strength, calculate mathematical bits entropy, and test dictionary sequences.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-emerald-400">Credentials Input Panel</h3>
            
            <div className="space-y-4">
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter a password to test security metrics..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl pl-4 pr-12 py-4 text-sm text-slate-300 placeholder-slate-700 outline-none transition-all duration-200 font-mono tracking-wider"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-4 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              {password && (
                <div className="flex justify-between items-center animate-fadeIn">
                  <span className="text-[10px] font-mono text-slate-500">
                    Passwords checked locally. Click below to register an audit report.
                  </span>
                  
                  {!logSaved ? (
                    <button
                      onClick={handleSaveLog}
                      disabled={loading}
                      className="py-2 px-4 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-semibold text-xs tracking-wide transition-all"
                    >
                      {loading ? 'Recording...' : 'Register Audit Log'}
                    </button>
                  ) : (
                    <button
                      onClick={handleDownloadReport}
                      className="py-2 px-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 font-bold text-xs tracking-wide transition-all flex items-center space-x-1.5"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download PDF Audit</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Real-time Checklist Grid */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-slate-400">Entropy Requirements</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2.5 text-sm">
                <div className={`p-1 rounded-full ${password.length >= 12 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-950 text-slate-600'}`}>
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
                <span className={password.length >= 12 ? 'text-slate-300 font-semibold' : 'text-slate-500'}>Length (12+ chars)</span>
              </div>

              <div className="flex items-center space-x-2.5 text-sm">
                <div className={`p-1 rounded-full ${analysis?.has_upper ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-950 text-slate-600'}`}>
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
                <span className={analysis?.has_upper ? 'text-slate-300 font-semibold' : 'text-slate-500'}>Uppercase Letters (A-Z)</span>
              </div>

              <div className="flex items-center space-x-2.5 text-sm">
                <div className={`p-1 rounded-full ${analysis?.has_lower ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-950 text-slate-600'}`}>
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
                <span className={analysis?.has_lower ? 'text-slate-300 font-semibold' : 'text-slate-500'}>Lowercase Letters (a-z)</span>
              </div>

              <div className="flex items-center space-x-2.5 text-sm">
                <div className={`p-1 rounded-full ${analysis?.has_digit ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-950 text-slate-600'}`}>
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
                <span className={analysis?.has_digit ? 'text-slate-300 font-semibold' : 'text-slate-500'}>Numeric Values (0-9)</span>
              </div>

              <div className="flex items-center space-x-2.5 text-sm col-span-2">
                <div className={`p-1 rounded-full ${analysis?.has_symbol ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-950 text-slate-600'}`}>
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
                <span className={analysis?.has_symbol ? 'text-slate-300 font-semibold' : 'text-slate-500'}>Special Symbols (e.g. @, #, $, %, !)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div className="space-y-6">
          {analysis ? (
            <div className="space-y-6 animate-fadeIn">
              {/* Strength Dial (Here high score is safe, so inverse = false) */}
              <ThreatMeter score={analysis.score} label="Password Safety Index" inverse={false} />

              {/* Entropy Stats */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4">Calculated Metrics</h4>
                <div className="space-y-3 text-xs leading-normal">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">Complexity Grade</span>
                    <span className={`font-mono font-bold ${getStrengthColor(analysis.strength)}`}>{analysis.strength.toUpperCase()}</span>
                  </div>
                  
                  <div className="flex justify-between items-center pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">Entropy Bits</span>
                    <span className="text-slate-300 font-mono font-semibold">{analysis.entropy_bits} bits</span>
                  </div>

                  <div className="flex justify-between items-center pb-2 border-b border-slate-800/80">
                    <span className="text-slate-500 font-semibold font-mono">Dictionary Sequences</span>
                    <span className={`font-mono font-bold ${analysis.in_dictionary ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {analysis.in_dictionary ? 'WARN: MATCH FOUND' : 'CLEAN'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Crack Estimations Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h4 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4">Brute-Force Timelines</h4>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3 text-xs text-slate-400 leading-normal">
                    <Clock className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-300">Online Rate-Limited Guessing</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">Estimated time: <strong className="text-slate-200">{analysis.crack_time_online}</strong></p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 text-xs text-slate-400 leading-normal">
                    <Clock className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-300">Offline GPU Cluster Cracking</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">Estimated time: <strong className="text-slate-200">{analysis.crack_time_offline}</strong></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-8 text-center h-80 flex flex-col justify-center items-center">
              <Key className="h-8 w-8 text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-400">Idle Alert Status</p>
              <p className="text-xs text-slate-500 max-w-xs mt-1">Input passwords into the credentials form to compile real-time metrics.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PasswordChecker;
