import React, { useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Key, Mail, User, AlertCircle, ShieldCheck } from 'lucide-react';

const Register = () => {
  const { register, verifyEmail, error } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Individual');
  const [loading, setLoading] = useState(false);
  
  // Verification states
  const [registeredUser, setRegisteredUser] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [demoCode, setDemoCode] = useState(''); // Holds generated code for easy copy-paste
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setValidationError('');
    setLoading(true);

    if (!username || !email || !password) {
      setValidationError('All credential parameters must be configured.');
      setLoading(false);
      return;
    }

    const regResult = await register(email, username, password, role);
    setLoading(false);
    
    if (regResult) {
      setRegisteredUser(regResult.email);
      setDemoCode(regResult.verification_code);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setValidationError('');
    setLoading(true);

    if (!verificationCode) {
      setValidationError('Verification code is required.');
      setLoading(false);
      return;
    }

    const success = await verifyEmail(registeredUser, verificationCode);
    setLoading(false);
    
    if (success) {
      setVerificationSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } else {
      setValidationError('Invalid authorization code.');
    }
  };

  const roles = [
    { value: 'Individual', label: 'Individual Auditor' },
    { value: 'Student', label: 'Cybersecurity Learner / Student' },
    { value: 'Organization', label: 'Corporate Organization' },
    { value: 'Admin', label: 'System Administrator' }
  ];

  return (
    <div className="flex-1 flex items-center justify-center min-h-screen bg-cyber-bg px-4 relative">
      <div className="grid-overlay"></div>
      
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 relative overflow-hidden shadow-2xl">
        <div className="scanline-effect opacity-30"></div>
        
        {/* Header Icon */}
        <div className="flex flex-col items-center justify-center mb-6">
          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/30 text-emerald-400 mb-3">
            <Shield className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">AUDITOR REGISTRATION</h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">REGISTER CYBER SHIELD KEYS</p>
        </div>

        {/* Errors Block */}
        {(validationError || error) && (
          <div className="mb-5 bg-rose-500/5 border border-rose-500/20 rounded-xl p-4 flex items-start space-x-3 text-rose-400">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h4 className="font-bold uppercase tracking-wider mb-0.5">Registration Alert</h4>
              <p>{validationError || error}</p>
            </div>
          </div>
        )}

        {/* Stage 1: Registration Form */}
        {!registeredUser && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Username</label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-600">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. root_operator"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl pl-11 pr-4 py-3.5 text-xs text-slate-300 placeholder-slate-700 outline-none transition-all duration-200"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Email address</label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-600">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. auditor@cybershield.org"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl pl-11 pr-4 py-3.5 text-xs text-slate-300 placeholder-slate-700 outline-none transition-all duration-200"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Security Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-3.5 text-xs text-slate-300 outline-none transition-all"
              >
                {roles.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Access Passphrase</label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-600">
                  <Key className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl pl-11 pr-4 py-3.5 text-xs text-slate-300 placeholder-slate-700 outline-none transition-all duration-200"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(16,185,129,0.15)] disabled:opacity-50 mt-2"
            >
              {loading ? 'Generating Hash Keys...' : 'Register Access Keys'}
            </button>

            <p className="text-center text-xs text-slate-500 mt-6 font-medium">
              Registered keys?{' '}
              <NavLink to="/login" className="text-emerald-400 hover:underline font-bold font-mono">ESTABLISH LINK</NavLink>
            </p>
          </form>
        )}

        {/* Stage 2: Email Verification */}
        {registeredUser && !verificationSuccess && (
          <form onSubmit={handleVerify} className="space-y-5 animate-fadeIn">
            {/* Demo Notification Bubble */}
            <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl text-xs text-emerald-400 leading-normal">
              <p className="font-bold uppercase tracking-wider mb-1">Demo Mail Server Output</p>
              <p>Email verification code sent to <strong>{registeredUser}</strong>.</p>
              <p className="mt-2 text-[10px] font-mono text-slate-500">
                Audit Override Code: <strong className="text-emerald-400 select-all font-bold">{demoCode}</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Authentication Code</label>
              <input
                type="text"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                placeholder="e.g. 54A7CD"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-3.5 text-center text-sm font-bold tracking-widest text-slate-300 placeholder-slate-750 outline-none transition-all"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs uppercase tracking-widest transition-all disabled:opacity-50"
            >
              {loading ? 'Verifying Code...' : 'Verify Cryptographic Key'}
            </button>
          </form>
        )}

        {/* Stage 3: Verification Success Notification */}
        {verificationSuccess && (
          <div className="py-8 text-center space-y-4 animate-fadeIn">
            <ShieldCheck className="h-16 w-16 text-emerald-400 mx-auto animate-pulse" />
            <h3 className="text-lg font-bold text-white uppercase tracking-wider">Verification Complete</h3>
            <p className="text-xs text-slate-500 font-mono">REDIRECTING TO SYSTEM GATEWAY TERMINAL...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Register;
