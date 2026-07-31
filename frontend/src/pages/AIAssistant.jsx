import React, { useState, useEffect, useRef } from 'react';
import { useAuth, API_BASE } from '../context/AuthContext';
import { Terminal, Send, Trash2, ShieldAlert, Cpu } from 'lucide-react';

const AIAssistant = () => {
  const { token } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [sessionId, setSessionId] = useState(localStorage.getItem('cs_session_id') || '');
  const [loading, setLoading] = useState(false);
  
  const chatEndRef = useRef(null);

  // Generate session ID if not set
  useEffect(() => {
    if (!sessionId) {
      const newSession = Math.random().toString(36).substring(2, 15);
      localStorage.setItem('cs_session_id', newSession);
      setSessionId(newSession);
    }
  }, [sessionId]);

  // Load chat history
  useEffect(() => {
    const loadHistory = async () => {
      if (!sessionId) return;
      try {
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        const url = `${API_BASE}/assistant/history?session_id=${sessionId}`;
        
        const response = await fetch(url, { headers });
        if (response.ok) {
          const data = await response.json();
          // Transform history records into UI messages
          const uiMsgs = [];
          data.forEach(item => {
            uiMsgs.push({ role: 'user', content: item.user_message });
            uiMsgs.push({ role: 'assistant', content: item.assistant_message });
          });
          setMessages(uiMsgs);
        }
      } catch (err) {
        console.error("Failed to load chat history:", err);
      }
    };
    
    loadHistory();
  }, [sessionId, token]);

  // Auto scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || loading) return;

    const userQuery = inputValue.trim();
    setInputValue('');
    
    // Add user message to UI immediately
    setMessages(prev => [...prev, { role: 'user', content: userQuery }]);
    setLoading(true);

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${API_BASE}/assistant/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: userQuery,
          session_id: sessionId
        })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
      } else {
        throw new Error("Failure communicating with security gateway.");
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `[ERROR] Secure gateway connection failed: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Initialize memory purge sequence? All threat logs will be cleared.")) return;
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      await fetch(`${API_BASE}/assistant/clear`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ session_id: sessionId })
      });
      
      setMessages([]);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-cyber-bg">
      {/* Top Header */}
      <div className="p-6 border-b border-slate-800 bg-slate-900/60 flex justify-between items-center shrink-0">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20 text-emerald-400">
            <Terminal className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-wide uppercase">AI Cyber Command Assistant</h2>
            <p className="text-[10px] text-slate-500 font-mono">Secured sandbox session ID: {sessionId.substring(0, 8)}...</p>
          </div>
        </div>

        <button
          onClick={handleClearHistory}
          className="p-2 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-rose-400 transition-colors border border-transparent hover:border-slate-800"
          title="Purge Conversational Buffer"
        >
          <Trash2 className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Messages Sandbox View */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 font-mono text-xs">
        {/* System Message */}
        <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-900/20 text-slate-500 flex items-start space-x-3 leading-relaxed max-w-2xl">
          <ShieldAlert className="h-5 w-5 text-emerald-500/40 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-400">CYBERSHIELD AI BOTNET SHELL LINKED</p>
            <p className="text-[10px] mt-0.5">
              Ask about SQL injection, cross-site scripting vulnerabilities, server hardening, firewall setups, or cryptanalysis. Answers conform to OWASP guidelines.
            </p>
          </div>
        </div>

        {/* Dynamic Chats */}
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex items-start space-x-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start animate-fadeIn'}`}
          >
            {msg.role !== 'user' && (
              <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20 text-emerald-400 shrink-0">
                <Cpu className="h-4 w-4" />
              </div>
            )}
            
            <div className={`p-4 rounded-xl border max-w-2xl leading-relaxed whitespace-pre-wrap
              ${msg.role === 'user'
                ? 'bg-slate-900 border-slate-800 text-slate-300'
                : 'bg-slate-950 border-emerald-500/10 text-emerald-400/90'
              }
            `}>
              {msg.role === 'user' ? msg.content : (
                <div className="space-y-3 font-mono">
                  {msg.content.split('\n').map((line, lidx) => {
                    if (line.trim().startsWith('####') || line.trim().startsWith('###') || line.trim().startsWith('**')) {
                      return <p key={lidx} className="font-bold text-white mt-3 uppercase tracking-wider">{line.replace(/#|\*/g, '').trim()}</p>;
                    }
                    if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
                      return <li key={lidx} className="ml-4 list-disc text-emerald-500/80 mt-1">{line.replace(/•|-/g, '').trim()}</li>;
                    }
                    // Code highlight markers
                    if (line.startsWith('    ') || line.includes('import ') || line.includes('def ')) {
                      return <pre key={lidx} className="bg-slate-900/60 p-2 rounded text-slate-300 border border-slate-800 mt-1 overflow-x-auto">{line}</pre>;
                    }
                    return <p key={lidx}>{line}</p>;
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-start space-x-3 animate-pulse">
            <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20 text-emerald-400 shrink-0">
              <Cpu className="h-4 w-4" />
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/10 text-emerald-400/60 flex items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              <span>Gemini compiling neural response matrix...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef}></div>
      </div>

      {/* Message Input Bar */}
      <div className="p-6 border-t border-slate-800 bg-slate-900/40 shrink-0">
        <form onSubmit={handleSendMessage} className="flex space-x-3 max-w-4xl mx-auto">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Query security issues (e.g. explain XSS vulnerability)..."
            className="flex-1 bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-4 py-3.5 text-xs text-slate-300 placeholder-slate-700 outline-none transition-all duration-200 font-mono tracking-wide"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !inputValue.trim()}
            className="py-3 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white font-bold transition-all shrink-0 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.15)]"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default AIAssistant;
