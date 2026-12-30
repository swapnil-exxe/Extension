import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';

interface PinGateProps {
  onUnlock: () => void;
}

const VALID_PIN = '6767';

export const PinGate: React.FC<PinGateProps> = ({ onUnlock }) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [error, setError] = useState<boolean>(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const submitPin = (nextDigits: string[]) => {
    const code = nextDigits.join('');
    if (code.length < 4) return;
    if (code === VALID_PIN) {
      setError(false);
      onUnlock();
    } else {
      setError(true);
      setTimeout(() => {
        setDigits(['', '', '', '']);
        setError(false);
        inputRefs.current[0]?.focus();
      }, 550);
    }
  };

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const copy = [...digits];
      copy[index] = '';
      setDigits(copy);
      return;
    }

    // Support pasting 4 digits at once
    if (clean.length > 1) {
      const pasted = clean.slice(0, 4).split('');
      const copy = ['', '', '', ''];
      pasted.forEach((d, i) => {
        copy[i] = d;
      });
      setDigits(copy);
      const focusIdx = Math.min(3, pasted.length - 1);
      inputRefs.current[focusIdx]?.focus();
      if (pasted.length === 4) submitPin(copy);
      return;
    }

    const copy = [...digits];
    copy[index] = clean;
    setDigits(copy);

    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    } else {
      submitPin(copy);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      const copy = [...digits];
      copy[index - 1] = '';
      setDigits(copy);
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-black text-white relative flex items-center justify-center p-6 overflow-hidden">
      {/* Subtle Ambient Glass Background (hides website completely) */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[620px] h-[420px] rounded-full bg-white/[0.04] blur-[120px]" />
        <div className="absolute bottom-1/4 left-1/3 w-[380px] h-[380px] rounded-full bg-sky-500/[0.05] blur-[130px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={
          error
            ? { opacity: 1, scale: 1, x: [0, -10, 10, -8, 8, 0] }
            : { opacity: 1, scale: 1, x: 0, y: 0 }
        }
        transition={{ duration: error ? 0.38 : 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="liquid-glass relative z-10 w-full max-w-sm rounded-[32px] p-8 sm:p-10 text-center"
      >
        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto mb-5">
          <Lock className="w-5 h-5 text-white" />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Enter Access PIN
        </h1>
        <p className="text-xs text-zinc-400 mt-1.5">
          Enter the 4-digit PIN to unlock Beyonder.
        </p>

        {/* 4 Glass PIN Boxes */}
        <div className="mt-7 grid grid-cols-4 gap-3">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={digit}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              aria-label={`PIN digit ${idx + 1}`}
              className={`h-16 w-full rounded-2xl text-center text-2xl font-semibold text-white bg-white/[0.06] backdrop-blur-xl border transition focus:outline-none ${
                error
                  ? 'border-rose-400/80 bg-rose-500/10'
                  : digit
                    ? 'border-white/50 bg-white/[0.12]'
                    : 'border-white/15 focus:border-white/60'
              }`}
            />
          ))}
        </div>

        <div className="h-5 mt-4">
          {error && (
            <p className="text-xs text-rose-400 font-medium">
              Incorrect PIN. Try again.
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
};
