import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import PhishingDetector from './pages/PhishingDetector';
import URLScanner from './pages/URLScanner';
import PasswordChecker from './pages/PasswordChecker';
import CodeScanner from './pages/CodeScanner';
import LogAnalyzer from './pages/LogAnalyzer';
import MalwareScanner from './pages/MalwareScanner';
import AIAssistant from './pages/AIAssistant';
import LearningHub from './pages/LearningHub';
import Login from './pages/Login';
import Register from './pages/Register';

// Layout wrapper for routes requiring sidebar
const CommandCenterLayout = ({ children }) => {
  return (
    <div className="min-h-screen flex bg-cyber-bg relative overflow-hidden">
      <div className="grid-overlay"></div>
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 relative">
        {children}
      </main>
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Core Command Modules (wrapped in sidebar layout) */}
          <Route path="/" element={
            <CommandCenterLayout>
              <Dashboard />
            </CommandCenterLayout>
          } />
          
          <Route path="/phishing" element={
            <CommandCenterLayout>
              <PhishingDetector />
            </CommandCenterLayout>
          } />

          <Route path="/url" element={
            <CommandCenterLayout>
              <URLScanner />
            </CommandCenterLayout>
          } />

          <Route path="/password" element={
            <CommandCenterLayout>
              <PasswordChecker />
            </CommandCenterLayout>
          } />

          <Route path="/code" element={
            <CommandCenterLayout>
              <CodeScanner />
            </CommandCenterLayout>
          } />

          <Route path="/logs" element={
            <CommandCenterLayout>
              <LogAnalyzer />
            </CommandCenterLayout>
          } />

          <Route path="/malware" element={
            <CommandCenterLayout>
              <MalwareScanner />
            </CommandCenterLayout>
          } />

          <Route path="/assistant" element={
            <CommandCenterLayout>
              <AIAssistant />
            </CommandCenterLayout>
          } />

          <Route path="/learning" element={
            <CommandCenterLayout>
              <LearningHub />
            </CommandCenterLayout>
          } />

          {/* Catch-all Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
