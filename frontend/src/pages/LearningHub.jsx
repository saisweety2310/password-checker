import React, { useState } from 'react';
import QuizCard from '../components/QuizCard';
import { BookOpen, HelpCircle, Trophy, BookMarked, ShieldCheck } from 'lucide-react';

const LearningHub = () => {
  const [quizScore, setQuizScore] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [correctAnswers, setCorrectAnswers] = useState(0);

  const QUIZ_QUESTIONS = [
    {
      topic: "SQL Injection",
      question: "Which of the following is the most robust prevention method against SQL Injection (SQLi)?",
      options: [
        "Replacing single quote characters with double quotes.",
        "Using prepared statements with parameterized queries.",
        "Restricting database access to administrative users only.",
        "Storing the SQL tables inside encrypted filesystem volumes."
      ],
      answerIdx: 1,
      explanation: "Parameterized queries separate the query structure from the user input. When parameters are compiled by the database driver, they can never be executed as SQL command tokens, rendering SQLi impossible."
    },
    {
      topic: "Password Security",
      question: "Why should cryptographic salt be appended to passwords before hashing?",
      options: [
        "To increase the processing time of encryption loops.",
        "To enforce uppercase complexity criteria automatically.",
        "To prevent matching precomputed hashes in lookup tables (Rainbow Tables).",
        "To mask password lengths during offline network transfers."
      ],
      answerIdx: 2,
      explanation: "A salt is a unique random string. By hashing passwords with a salt, two identical passwords produce entirely different hashes. This blocks attackers from querying precompiled dictionary tables (rainbow tables) to reverse hashes."
    },
    {
      topic: "Web Security",
      question: "What does the presence of an SSL/TLS certificate (HTTPS) guarantee?",
      options: [
        "The website is owned by a safe, verified business and contains zero malware.",
        "The transmission between your browser and the server is encrypted.",
        "The hosting provider has enabled stateful inspection firewalls.",
        "Your local web browsers cache is protected against cross-site scripting."
      ],
      answerIdx: 1,
      explanation: "HTTPS encrypts the traffic in transit, preventing eavesdropping (Man-in-the-Middle attacks). However, malicious users can still obtain SSL certificates, meaning HTTPS does not guarantee the site itself is clean or trustworthy."
    },
    {
      topic: "Phishing Filters",
      question: "An email from 'service@paypa1-support.com' claims your account is locked and demands a password update within 2 hours. What are the signs of phishing?",
      options: [
        "Homoglyph/spelled domain spoofing ('paypa1' instead of 'paypal').",
        "Manufactured urgency ('within 2 hours').",
        "Credential inquiry ('password update link').",
        "All of the above."
      ],
      answerIdx: 3,
      explanation: "Phishing campaigns rely on social engineering. Spoofed sender addresses, artificial emergency threats, and links leading to external credential harvesting pages are classical indicators of phishing vectors."
    }
  ];

  const handleNextQuestion = (isCorrect) => {
    if (isCorrect) {
      setCorrectAnswers(prev => prev + 1);
    }
    
    if (currentIdx + 1 < QUIZ_QUESTIONS.length) {
      setCurrentIdx(prev => prev + 1);
    } else {
      setQuizFinished(true);
    }
  };

  const resetQuiz = () => {
    setCurrentIdx(0);
    setCorrectAnswers(0);
    setQuizFinished(false);
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto max-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <BookOpen className="h-6 w-6 text-emerald-400" />
            <span>CYBER COMMAND ACADEMY</span>
          </h2>
          <p className="text-sm text-slate-400">Upgrade your defensive protocols, play interactive security quizzes, and study OWASP Top 10 guides.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quiz Sandbox (Col span 2) */}
        <div className="lg:col-span-2 space-y-6">
          {!quizFinished ? (
            <QuizCard
              question={QUIZ_QUESTIONS[currentIdx]}
              index={currentIdx}
              totalQuestions={QUIZ_QUESTIONS.length}
              onNext={handleNextQuestion}
            />
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-2xl animate-fadeIn">
              <Trophy className="h-16 w-16 text-amber-400 mx-auto mb-4 animate-bounce" />
              <h3 className="text-xl font-bold text-white mb-2">Quiz Module Completed</h3>
              <p className="text-slate-400 text-sm mb-6 max-w-sm mx-auto">
                Authentication sequence verified. You correctly answered <strong className="text-emerald-400">{correctAnswers} of {QUIZ_QUESTIONS.length}</strong> modules.
              </p>
              
              <div className="flex justify-center space-x-3">
                <button
                  onClick={resetQuiz}
                  className="py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs tracking-wide transition-all shadow-[0_0_20px_rgba(16,185,129,0.15)]"
                >
                  Rerun Verification Test
                </button>
              </div>
            </div>
          )}

          {/* Core Defensive Guides */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-slate-400 flex items-center space-x-2">
              <BookMarked className="h-4.5 w-4.5 text-emerald-400" />
              <span>OWASP Top 10 Security Posture</span>
            </h3>
            
            <div className="space-y-4">
              <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 text-xs">
                <h4 className="font-bold text-slate-200 mb-1">A01:2021 – Broken Access Control</h4>
                <p className="text-slate-400 leading-relaxed">
                  Enforce access controls by checking permissions server-side on every REST request. Never rely on the client frontend hidden buttons to restrict user actions.
                </p>
              </div>

              <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 text-xs">
                <h4 className="font-bold text-slate-200 mb-1">A02:2021 – Cryptographic Failures</h4>
                <p className="text-slate-400 leading-relaxed">
                  Encrypt all sensitive data in transit (HTTPS with strong TLS ciphers) and at rest. Use proven password key derivation functions like bcrypt or PBKDF2.
                </p>
              </div>

              <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 text-xs">
                <h4 className="font-bold text-slate-200 mb-1">A03:2021 – Injection</h4>
                <p className="text-slate-400 leading-relaxed">
                  Sanitize and validate all incoming inputs. Use ORM compilers or prepared parameterized variables to strip executable content from input variables.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Security Tips Sidebar */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest text-slate-400 flex items-center space-x-2">
              <ShieldCheck className="h-4.5 w-4.5 text-emerald-400" />
              <span>Daily Threat Intel Tips</span>
            </h3>
            
            <div className="space-y-4 text-xs font-light text-slate-400 leading-relaxed">
              <div className="pb-3.5 border-b border-slate-800/80">
                <h4 className="font-bold text-slate-300 mb-1 uppercase tracking-wide text-[10px]">Verify Link Redirects</h4>
                <p>Before typing in authentication forms, inspect the full redirect chain to confirm the active tab has not redirected to an unauthorized destination.</p>
              </div>

              <div className="pb-3.5 border-b border-slate-800/80">
                <h4 className="font-bold text-slate-300 mb-1 uppercase tracking-wide text-[10px]">MFA Authentication hooks</h4>
                <p>Deploy Multi-Factor Authentication (MFA) mechanisms. It provides secondary authentication checks even in cases where username credentials have leaked.</p>
              </div>

              <div>
                <h4 className="font-bold text-slate-300 mb-1 uppercase tracking-wide text-[10px]">Evade Executable extensions</h4>
                <p>Review standard scripting formats. Avoid executing downloaded scripts (`.bat`, `.sh`, `.vbs`) without verifying SHA256 checksums.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearningHub;
