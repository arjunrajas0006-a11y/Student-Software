import { useCallback, useEffect, useRef, useState } from 'react';
import { api, getErrorMessage, unwrap } from '../api/client.js';

const RETRY_MS = 3000;
const TYPING_MS = 600;

/**
 * Loads an attempt, saves each answer to the server and runs the countdown.
 * An answer that could not be sent stays in `pending` and is sent again.
 */
export function useAttempt(attemptId, onEnded) {
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState({});
  const [saveState, setSaveState] = useState('saved'); // saved, saving, failed
  const [left, setLeft] = useState(null);
  const pending = useRef(new Map());
  const sending = useRef(null);
  const timer = useRef(null);
  const endsAt = useRef(null);
  const alive = useRef(true);
  const ended = useRef(onEnded);
  ended.current = onEnded;

  // The server says how long is left, so a wrong clock on this computer does not matter.
  const setClock = useCallback((seconds) => { endsAt.current = performance.now() + seconds * 1000; setLeft(seconds); }, []);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    if (sending.current) return sending.current;
    const send = async () => {
      while (pending.current.size) {
        const [questionId, answer] = pending.current.entries().next().value;
        setSaveState('saving');
        try {
          const reply = unwrap(await api.put(`/student/attempts/${attemptId}/answers`, { question_id: questionId, answer }, { timeout: 10000 }));
          if (pending.current.get(questionId) === answer) pending.current.delete(questionId);
          setClock(reply.seconds_left);
        } catch (failure) {
          if (failure.response?.status === 409 || failure.response?.status === 404) { pending.current.clear(); if (alive.current) ended.current(); return false; }
          setSaveState('failed');
          if (alive.current) timer.current = window.setTimeout(flush, RETRY_MS);
          return false;
        }
      }
      setSaveState('saved');
      return true;
    };
    sending.current = send().finally(() => { sending.current = null; });
    return sending.current;
  }, [attemptId, setClock]);

  const answer = useCallback((questionId, value, typing = false) => {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    pending.current.set(questionId, value);
    setSaveState((state) => (state === 'failed' ? state : 'saving'));
    window.clearTimeout(timer.current);
    if (typing) timer.current = window.setTimeout(flush, TYPING_MS); else flush();
  }, [flush]);

  useEffect(() => {
    alive.current = true;
    api.get(`/student/attempts/${attemptId}`).then((response) => {
      if (!alive.current) return;
      const data = unwrap(response);
      setAttempt(data); setAnswers(data.answers); setClock(data.seconds_left);
    }).catch((failure) => {
      if (!alive.current) return;
      if (failure.response?.status === 409) ended.current(); else setError(getErrorMessage(failure));
    });
    return () => { alive.current = false; window.clearTimeout(timer.current); };
  }, [attemptId, setClock]);

  useEffect(() => {
    if (!attempt) return undefined;
    const tick = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((endsAt.current - performance.now()) / 1000));
      setLeft(seconds);
      if (seconds <= 2 && pending.current.size) flush();
    }, 250);
    const warn = (event) => { if (pending.current.size) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    window.addEventListener('online', flush);
    return () => { window.clearInterval(tick); window.removeEventListener('beforeunload', warn); window.removeEventListener('online', flush); };
  }, [attempt, flush]);

  return { attempt, error, answers, answer, flush, saveState, left };
}
