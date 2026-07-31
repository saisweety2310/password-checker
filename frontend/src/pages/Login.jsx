import React, { useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Key, Mail, AlertCircle } from 'lucide-react';

const Login = () => {
  const { login, error } = useAuth();
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    setLoading(true);

    if (!email || !password) {
      setValidationError('All credential blocks are required.');
      setLoading(false);
      return;
    }

    const success = await login(email, password);
    setLoading(false);
    if (success) {
      navigate('/');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center min-h-screen bg-cyber-bg px-4 relative">
      <div className="grid-overlay"></div>
      
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 relative overflow-hidden shadow-2xl">
        <div className="scanline-effect opacity-30"></div>
        
        {/* Header Icon */}
        <div className="flex flex-col items-center justify-center mb-8">
          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/30 text-emerald-400 mb-3">
            <Shield className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">CYBERSHIELD GATEWAY</h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">ESTABLISH SECURE SHELL SESSION</p>
        </div>

        {/* Errors Block */}
        {(validationError || error) && (
          <div className="mb-6 bg-rose-500/5 border border-rose-500/20 rounded-xl p-4 flex items-start space-x-3 text-rose-400">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h4 className="font-bold uppercase tracking-wider mb-0.5">Authorization Error</h4>
              <p>{validationError || error}</p>
            </div>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold text-slate-500 uppercase mb-2">Credentials Email</label>
            <div className="relative">
              <span className="absolute left-4 top-3.5 text-slate-600">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. administrator@shield.org"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl pl-11 pr-4 py-3.5 text-xs text-slate-300 placeholder-slate-700 outline-none transition-all duration-200"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xs font-mono font-bold text-slate-500 uppercase">Access Passphrase</label>
              <NavLink to="/forgot-password" className="text-[10px] text-emerald-400 hover:underline font-semibold font-mono">RECOVER PASSPHRASE</NavLink>
            </div>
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
            {loading ? 'Validating Keys...' : 'Initialize Connection'}
          </button>
        </form>

        {/* Footer Link */}
        <p className="text-center text-xs text-slate-500 mt-6 font-medium">
          New system auditor?{' '}
          <NavLink to="/register" className="text-emerald-400 hover:underline font-bold font-mono">REGISTER KEYS</NavLink>
        </p>
      </div>
    </div>
  );
};

export default Login;
