'use client';

import { useEffect, useState } from 'react';
import { ARENA_BUGS } from '@/lib/arenaBugs';
import { playSonar, playTick } from '@/lib/sound';
import { Moon } from './Moon';

const ROUND_SECONDS = 60;

function rankTitle(score: number) {
  if (score >= 8) return 'Staff Gremlin';
  if (score >= 5) return 'On-Call Survivor';
  if (score >= 2) return 'Alert Fatigue Veteran';
  return 'Optimistic Intern';
}

export function ArenaView() {
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem('wg:arena-best') || '0');
      if (Number.isFinite(saved)) setBest(saved);
    } catch {
      // Ignore
    }
  }, []);

  const bug = ARENA_BUGS[index];
  const answered = selected !== null || timeLeft === 0;

  useEffect(() => {
    if (answered || done) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 6 && t > 1) playTick(880, 0.03, 0.018);
        return t <= 1 ? 0 : t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [answered, done, index]);

  const handlePick = (lineIdx: number) => {
    if (answered || done) return;
    setSelected(lineIdx);
    if (lineIdx === bug.bugLine) {
      playSonar(true);
      const nextScore = score + 1;
      setScore(nextScore);
      setStreak((s) => s + 1);
      if (nextScore > best) {
        setBest(nextScore);
        try {
          localStorage.setItem('wg:arena-best', String(nextScore));
        } catch {
          // Ignore
        }
      }
    } else {
      playSonar(false);
      setStreak(0);
    }
  };

  const nextBug = () => {
    if (index + 1 >= ARENA_BUGS.length) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setTimeLeft(ROUND_SECONDS);
  };

  const restart = () => {
    setIndex(0);
    setSelected(null);
    setTimeLeft(ROUND_SECONDS);
    setScore(0);
    setStreak(0);
    setDone(false);
  };

  const isCorrect = selected === bug.bugLine;
  const orbitProgress = 1 - timeLeft / ROUND_SECONDS;

  if (done) {
    return (
      <main className="wg-page">
        <section className="wg-certificate wg-glass">
          <span className="lp-kicker">Wildgate · Official Commendation</span>
          <div style={{ width: 140 }} className="wl-moon-inline">
            <Moon variant="full" progress={score / ARENA_BUGS.length} />
          </div>
          <h1 style={{ margin: 0, fontSize: 'clamp(2.4rem, 5vw, 3.8rem)', fontWeight: 400, fontStyle: 'italic' }}>
            {rankTitle(score)}
          </h1>
          <p className="wg-page__sub" style={{ textAlign: 'center' }}>
            Identified {score} of {ARENA_BUGS.length} production incidents before orbit collapse.
            Personal best: {best}/{ARENA_BUGS.length}.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <button type="button" className="wg-btn wg-btn--primary" onClick={restart}>
              Run another orbit
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="wg-page">
      <section className="wg-page__hero">
        <div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="wg-badge wg-badge--mint">11 · Zero-Day Orbit</span>
            <span className="wg-badge wg-badge--amber">{bug.category}</span>
            <span className="wg-badge wg-badge--coral">{bug.severity}</span>
            <span className="wg-badge">
              Bug {index + 1}/{ARENA_BUGS.length}
            </span>
          </div>
          <h1 className="wg-page__title">{bug.title}</h1>
          <p className="wg-page__sub">{bug.prompt}</p>
          <div style={{ display: 'flex', gap: 16, marginTop: 14, fontSize: '0.84rem', color: 'var(--text-secondary)', fontFamily: 'var(--mono)' }}>
            <span>Time: {timeLeft}s</span>
            <span>Score: {score}</span>
            <span>Streak: {streak}</span>
            <span>Best: {best}</span>
          </div>
        </div>
        <div className="wl-moon-inline">
          <Moon variant="full" progress={orbitProgress} alert={timeLeft <= 12 || (answered && !isCorrect)} />
        </div>
      </section>

      <section className="wg-panel">
        <div className="wg-panel__head">
          <h2 className="wg-panel__title">Click the exact buggy line before orbit completes</h2>
          <span className="wg-badge wg-badge--phosphor">{timeLeft}s remaining</span>
        </div>

        <div>
          <div className="wg-ide-bar">
            <span>incident-{String(index + 1).padStart(2, '0')}.ts</span>
            <span>{bug.category} · {bug.severity}</span>
          </div>
          <div className="wg-code-editor" role="group" aria-label="Interactive code challenge">
          {bug.code.map((line, i) => {
            const cls = [
              'wg-code-line',
              answered && i === bug.bugLine ? 'wg-code-line--correct' : '',
              answered && selected === i && i !== bug.bugLine ? 'wg-code-line--wrong' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button
                key={i}
                type="button"
                className={cls}
                onClick={() => handlePick(i)}
                disabled={answered}
              >
                <span className="wg-code-num">{i + 1}</span>
                <span>{line}</span>
              </button>
            );
          })}
          </div>
        </div>

        {answered && (
          <div className={`wg-roast${isCorrect ? ' wg-roast--mint' : ' wg-roast--coral'}`} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong>
              {timeLeft === 0 && selected === null
                ? `Orbit expired. Prod caught fire on line ${bug.bugLine + 1}.`
                : isCorrect
                  ? `Bullseye on line ${bug.bugLine + 1}. Ship the hotfix.`
                  : `Missed (line ${bug.bugLine + 1} was the real culprit).`}
            </strong>
            <span>{bug.explanation}</span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: '0.8rem', color: 'var(--phosphor)' }}>
              Fix: {bug.fixHint}
            </span>
            <div style={{ marginTop: 4 }}>
              <button type="button" className="wg-btn wg-btn--primary wg-btn--sm" onClick={nextBug}>
                {index + 1 >= ARENA_BUGS.length ? 'See final rank' : 'Next incident →'}
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
