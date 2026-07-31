import React, { useState } from 'react';
import { CheckCircle2, XCircle, AlertCircle, ArrowRight } from 'lucide-react';

const QuizCard = ({ question, index, totalQuestions, onNext }) => {
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSelect = (idx) => {
    if (submitted) return;
    setSelectedIdx(idx);
  };

  const handleSubmit = () => {
    if (selectedIdx === null) return;
    setSubmitted(true);
  };

  const handleNext = () => {
    setSelectedIdx(null);
    setSubmitted(false);
    onNext(selectedIdx === question.answerIdx);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-2xl">
      {/* Top Header stats */}
      <div className="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
        <span className="text-xs font-mono font-bold tracking-widest text-emerald-400 uppercase">
          QUIZ MODULE — CHALLENGE {index + 1} OF {totalQuestions}
        </span>
        <span className="text-xs text-slate-500 font-medium">Topic: {question.topic}</span>
      </div>

      {/* Question */}
      <h3 className="text-lg font-bold text-white mb-6 leading-snug">
        {question.question}
      </h3>

      {/* Options List */}
      <div className="space-y-3 mb-6">
        {question.options.map((option, idx) => {
          let optionStyle = "border-slate-800 bg-slate-950/40 hover:bg-slate-800/40 hover:border-slate-700 text-slate-300";
          
          if (submitted) {
            if (idx === question.answerIdx) {
              optionStyle = "border-emerald-500/50 bg-emerald-500/10 text-emerald-400";
            } else if (idx === selectedIdx) {
              optionStyle = "border-rose-500/50 bg-rose-500/10 text-rose-400";
            } else {
              optionStyle = "border-slate-800/40 bg-slate-950/20 text-slate-500 opacity-60";
            }
          } else if (idx === selectedIdx) {
            optionStyle = "border-emerald-400 bg-emerald-400/5 text-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.05)]";
          }

          return (
            <button
              key={idx}
              disabled={submitted}
              onClick={() => handleSelect(idx)}
              className={`w-full flex items-center justify-between p-4 rounded-xl border text-left text-sm font-medium transition-all duration-200 ${optionStyle}`}
            >
              <span>{option}</span>
              {submitted && idx === question.answerIdx && <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 ml-3" />}
              {submitted && idx === selectedIdx && idx !== question.answerIdx && <XCircle className="h-5 w-5 text-rose-400 shrink-0 ml-3" />}
            </button>
          );
        })}
      </div>

      {/* Action Footer */}
      {!submitted ? (
        <button
          onClick={handleSubmit}
          disabled={selectedIdx === null}
          className={`w-full flex items-center justify-center space-x-2 py-3.5 px-6 rounded-xl font-bold transition-all duration-200
            ${selectedIdx !== null
              ? 'bg-emerald-500 text-white hover:bg-emerald-600 hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] cursor-pointer'
              : 'bg-slate-800 text-slate-500 border border-slate-800 cursor-not-allowed'
            }
          `}
        >
          <span>Submit Verification</span>
        </button>
      ) : (
        <div className="space-y-4 animate-fadeIn">
          {/* Explanation panel */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-start space-x-3">
            <AlertCircle className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Defense briefing</h4>
              <p className="text-xs text-slate-400 leading-relaxed">{question.explanation}</p>
            </div>
          </div>
          
          <button
            onClick={handleNext}
            className="w-full flex items-center justify-center space-x-2 py-3.5 px-6 rounded-xl bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700 font-bold transition-all duration-200"
          >
            <span>Load Next Protocol</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default QuizCard;
