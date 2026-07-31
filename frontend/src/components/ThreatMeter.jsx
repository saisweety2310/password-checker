import React from 'react';

const ThreatMeter = ({ score = 0, label = "Risk Score", inverse = false }) => {
  // If inverse is true, high score = unsafe (e.g. Risk score).
  // If inverse is false, high score = safe (e.g. Password strength, Safe score).
  const normalizedScore = Math.min(Math.max(score, 0), 100);
  
  // Calculate color
  const getColor = () => {
    if (inverse) {
      // Risk Score: High is bad
      if (normalizedScore >= 70) return 'text-rose-500 stroke-rose-500 shadow-rose-500/20';
      if (normalizedScore >= 35) return 'text-amber-500 stroke-amber-500 shadow-amber-500/20';
      return 'text-emerald-500 stroke-emerald-500 shadow-emerald-500/20';
    } else {
      // Safe Score: High is good
      if (normalizedScore >= 75) return 'text-emerald-500 stroke-emerald-500 shadow-emerald-500/20';
      if (normalizedScore >= 45) return 'text-amber-500 stroke-amber-500 shadow-amber-500/20';
      return 'text-rose-500 stroke-rose-500 shadow-rose-500/20';
    }
  };

  const getThreatLabel = () => {
    if (inverse) {
      if (normalizedScore >= 70) return 'CRITICAL';
      if (normalizedScore >= 35) return 'WARNING';
      return 'SECURE';
    } else {
      if (normalizedScore >= 75) return 'SECURE';
      if (normalizedScore >= 45) return 'WARNING';
      return 'VULNERABLE';
    }
  };

  // SVG parameters
  const radius = 60;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (normalizedScore / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-slate-950/30 rounded-2xl border border-slate-800/80">
      <div className="relative flex items-center justify-center w-36 h-36">
        {/* Background track circle */}
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="72"
            cy="72"
            r={radius}
            className="stroke-slate-800 fill-transparent"
            strokeWidth={strokeWidth}
          />
          {/* Animated glow progress circle */}
          <circle
            cx="72"
            cy="72"
            r={radius}
            className={`fill-transparent transition-all duration-1000 ease-out ${getColor()}`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        {/* Centered text */}
        <div className="absolute text-center">
          <span className="text-3xl font-extrabold tracking-tight text-white block">
            {normalizedScore}%
          </span>
          <span className={`text-[10px] font-mono font-bold tracking-widest uppercase mt-0.5 inline-block ${getColor()}`}>
            {getThreatLabel()}
          </span>
        </div>
      </div>
      <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider mt-4">{label}</span>
    </div>
  );
};

export default ThreatMeter;
