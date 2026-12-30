import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';

interface PinGateProps {
  onUnlock: () => void;
}

const VALID_PIN = '6767';
const MAX_ATTEMPTS = 7;
const LOCKOUT_MS = 5 * 60 * 1000; // 5 minutes
const ATTEMPTS_KEY = 'beyonder_pin_attempts_v2';
const LOCK_UNTIL_KEY = 'beyonder_pin_lock_until_v2';

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PinGate: React.FC<PinGateProps> = ({ onUnlock }) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [attemptsUsed, setAttemptsUsed] = useState<number>(() => {
    try {
      const lockUntil = parseInt(localStorage.getItem(LOCK_UNTIL_KEY) || '0', 10);
      if (lockUntil > 0 && Date.now() >= lockUntil) {
        localStorage.removeItem(LOCK_UNTIL_KEY);
        localStorage.removeItem(ATTEMPTS_KEY);
        return 0;
      }
      const saved = parseInt(localStorage.getItem(ATTEMPTS_KEY) || '0', 10);
      if (saved >= MAX_ATTEMPTS && (!lockUntil || lockUntil <= Date.now())) {
        localStorage.removeItem(ATTEMPTS_KEY);
        localStorage.removeItem(LOCK_UNTIL_KEY);
        return 0;
      }
      return Number.isFinite(saved) && saved >= 0 ? Math.min(saved, MAX_ATTEMPTS) : 0;
    } catch {
      return 0;
    }
  });
  const [lockUntil, setLockUntil] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem(LOCK_UNTIL_KEY) || '0', 10);
      return Number.isFinite(saved) && saved > Date.now() ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [remainingMs, setRemainingMs] = useState<number>(() => Math.max(0, lockUntil - Date.now()));
  const [error, setError] = useState<boolean>(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const isLockedOut = lockUntil > Date.now();
  const attemptsLeft = Math.max(0, MAX_ATTEMPTS - attemptsUsed);

  useEffect(() => {
    if (!isLockedOut) {
      inputRefs.current[0]?.focus();
      return;
    }

    const tick = () => {
      const left = lockUntil - Date.now();
      if (left <= 0) {
        setLockUntil(0);
        setRemainingMs(0);
        setAttemptsUsed(0);
        try {
          localStorage.removeItem(LOCK_UNTIL_KEY);
          localStorage.removeItem(ATTEMPTS_KEY);
        } catch {}
        setTimeout(() => inputRefs.current[0]?.focus(), 50);
      } else {
        setRemainingMs(left);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isLockedOut, lockUntil]);

  const submitPin = (nextDigits: string[]) => {
    if (isLockedOut) return;
    const code = nextDigits.join('');
    if (code.length < 4) return;

    if (code === VALID_PIN) {
      setError(false);
      try {
        localStorage.removeItem(ATTEMPTS_KEY);
        localStorage.removeItem(LOCK_UNTIL_KEY);
      } catch {}
      onUnlock();
    } else {
      const nextAttempts = Math.min(MAX_ATTEMPTS, attemptsUsed + 1);
      setAttemptsUsed(nextAttempts);
      try {
        localStorage.setItem(ATTEMPTS_KEY, String(nextAttempts));
      } catch {}

      if (nextAttempts >= MAX_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_MS;
        setLockUntil(until);
        setRemainingMs(LOCKOUT_MS);
        try {
          localStorage.setItem(LOCK_UNTIL_KEY, String(until));
        } catch {}
      }

      setError(true);
      setTimeout(() => {
        setDigits(['', '', '', '']);
        setError(false);
        if (nextAttempts < MAX_ATTEMPTS) {
          inputRefs.current[0]?.focus();
        }
      }, 550);
    }
  };

  const handleChange = (index: number, value: string) => {
    if (isLockedOut) return;
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const copy = [...digits];
      copy[index] = '';
      setDigits(copy);
      return;
    }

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
    if (isLockedOut) return;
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
        <div
          className={`w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto mb-5 ${
            isLockedOut
              ? 'bg-rose-500/15 border-rose-400/30'
              : 'bg-white/10 border-white/15'
          }`}
        >
          <Lock className={`w-5 h-5 ${isLockedOut ? 'text-rose-400' : 'text-white'}`} />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-white">
          {isLockedOut ? 'Too Many Attempts' : 'Enter Access PIN'}
        </h1>
        <p className="text-xs text-zinc-400 mt-1.5">
          {isLockedOut
            ? `Try again in ${formatCountdown(remainingMs)}`
            : 'Enter the 4-digit PIN to unlock Beyonder.'}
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
              disabled={isLockedOut}
              value={digit}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              aria-label={`PIN digit ${idx + 1}`}
              className={`h-16 w-full rounded-2xl text-center text-2xl font-semibold text-white bg-white/[0.06] backdrop-blur-xl border transition focus:outline-none disabled:opacity-35 disabled:cursor-not-allowed ${
                isLockedOut || error
                  ? 'border-rose-400/80 bg-rose-500/10'
                  : digit
                    ? 'border-white/50 bg-white/[0.12]'
                    : 'border-white/15 focus:border-white/60'
              }`}
            />
          ))}
        </div>

        <div className="h-5 mt-4">
          {isLockedOut ? (
            <p className="text-xs text-rose-400 font-medium">
              Locked for 5 minutes • {formatCountdown(remainingMs)} left
            </p>
          ) : (
            <p className={`text-xs font-medium ${error || attemptsUsed > 0 ? 'text-rose-400' : 'text-zinc-400'}`}>
              {error ? 'Incorrect PIN • ' : ''}
              {attemptsLeft} {attemptsLeft === 1 ? 'attempt' : 'attempts'} left
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
};
