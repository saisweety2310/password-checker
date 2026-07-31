import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Shield, 
  Mail, 
  Globe, 
  Key, 
  Code, 
  FileText, 
  Bug, 
  Terminal, 
  BookOpen, 
  LogOut,
  User
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: Shield },
    { name: 'Phishing Detector', path: '/phishing', icon: Mail },
    { name: 'URL Scanner', path: '/url', icon: Globe },
    { name: 'Password Analyzer', path: '/password', icon: Key },
    { name: 'Code Auditor', path: '/code', icon: Code },
    { name: 'Server Log Analyzer', path: '/logs', icon: FileText },
    { name: 'Malware Sandbox', path: '/malware', icon: Bug },
    { name: 'AI Command Assistant', path: '/assistant', icon: Terminal },
    { name: 'Cyber Academy', path: '/learning', icon: BookOpen },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col min-h-screen text-slate-300">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 flex items-center space-x-3">
        <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/30">
          <Shield className="h-6 w-6 text-emerald-400" />
        </div>
        <div>
          <h1 className="font-bold text-white tracking-wide text-lg">CYBERSHIELD</h1>
          <span className="text-[10px] font-mono text-emerald-400 tracking-widest uppercase">AI Threat Intel</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => `
                flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group
                ${isActive 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.05)]' 
                  : 'hover:bg-slate-800/60 hover:text-white border border-transparent'
                }
              `}
            >
              <Icon className="h-5 w-5 transition-transform group-hover:scale-105" />
              <span className="text-sm font-medium">{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* User Section / Auth Footer */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        {user ? (
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-slate-800 rounded-lg border border-slate-700">
                <User className="h-4 w-4 text-slate-300" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-white truncate">{user.username}</p>
                <span className="inline-block text-[9px] px-1.5 py-0.5 font-semibold font-mono rounded bg-slate-800 text-slate-400 border border-slate-700 mt-0.5">
                  {user.role}
                </span>
              </div>
            </div>
            <button
              onClick={logout}
              className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-lg border border-slate-800 hover:border-rose-500/30 hover:bg-rose-500/5 hover:text-rose-400 text-slate-400 text-xs font-semibold transition-all duration-200"
            >
              <LogOut className="h-4 w-4" />
              <span>Disconnect Session</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-slate-500 text-center">Session running anonymously</p>
            <div className="flex space-x-2">
              <NavLink 
                to="/login" 
                className="flex-1 text-center py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all duration-150"
              >
                Sign In
              </NavLink>
              <NavLink 
                to="/register" 
                className="flex-1 text-center py-2 px-3 rounded-lg border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold transition-all duration-150"
              >
                Sign Up
              </NavLink>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
