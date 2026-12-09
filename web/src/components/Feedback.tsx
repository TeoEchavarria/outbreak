import { useEffect, useState } from 'react';
import { fetchNonce, hasServer, submitFeedback } from '../ranking';
import { useStore } from '../store';
import { useTr } from '../useTr';

export const REPO_URL = 'https://github.com/TeoEchavarria/outbreak';
const FACES = ['😞', '😕', '😐', '🙂', '😍'];
const CATS: [string, string, string][] = [['bug', '🐞 Bug', '🐞 Bug'], ['idea', '💡 Idea', '💡 Idea'], ['balance', '⚖ Balance', '⚖ Balance'], ['otro', '💬 Otro', '💬 Other']];

/** Enlace al repositorio en GitHub (se abre en pestana nueva, sin enviar datos). */
export function GithubLink({ className = 'iconbtn', label = false }: { className?: string; label?: boolean }) {
  const { lang } = useTr();
  return (
    <a className={className} href={REPO_URL} target="_blank" rel="noopener noreferrer" title={lang === 'es' ? 'Ver el código en GitHub' : 'View the code on GitHub'} aria-label="GitHub" onClick={(e) => e.stopPropagation()}>
      <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 005.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.5 7.5 0 014 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
      {label && <span style={{ marginLeft: 6 }}>GitHub</span>}
    </a>
  );
}
export function FeedbackButton({ className = 'iconbtn', label = false }: { className?: string; label?: boolean }) {
  const { lang } = useTr();
  const open = useStore((s) => s.setFeedback);
  return <button className={className} onClick={(e) => { e.stopPropagation(); open(true); }} title={lang === 'es' ? 'Enviar comentarios rápidos' : 'Send quick feedback'} aria-label="feedback">💬{label && <span style={{ marginLeft: 6 }}>{lang === 'es' ? 'Comentarios' : 'Feedback'}</span>}</button>;
}

/** Comentarios rapidos: carita + categoria + texto corto. Honeypot oculto, nonce firmado y evidencia humana; sin datos personales. */
export default function Feedback() {
  const { lang } = useTr();
  const es = lang === 'es';
  const openFb = useStore((s) => s.feedbackOpen);
  const setOpen = useStore((s) => s.setFeedback);
  const screen = useStore((s) => s.screen);
  const [rating, setRating] = useState(0);
  const [cat, setCat] = useState('idea');
  const [text, setText] = useState('');
  const [trap, setTrap] = useState('');
  const [nonce, setNonce] = useState<{ n: string; ts: number; sig: string } | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'fail'>('idle');
  useEffect(() => { if (openFb) { setState('idle'); void fetchNonce().then(setNonce); } }, [openFb]);
  if (!openFb) return null;
  const close = () => { setOpen(false); setText(''); setRating(0); };
  const issue = () => `${REPO_URL}/issues/new?labels=feedback&title=${encodeURIComponent(`[${cat}] ${text.slice(0, 50) || 'Feedback'}`)}&body=${encodeURIComponent(`${text}\n\nRating: ${rating || '-'}/5 · screen: ${screen} · lang: ${lang}`)}`;
  const send = async () => {
    if (!rating || text.trim().length < 3) return;
    setState('sending');
    const ok = await submitFeedback({ rating, category: cat, text, lang, screen, website: trap }, nonce);
    setState(ok ? 'ok' : 'fail');
  };
  return (
    <div className="modal fb-modal" onClick={close} role="dialog" aria-modal="true" aria-label="feedback">
      <div className="sheet fb" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
        <h2>💬 {es ? 'Comentarios rápidos' : 'Quick feedback'}</h2>
        {state === 'ok' ? <p className="fb-done">✔ {es ? '¡Gracias! Lo leeremos.' : 'Thanks! We will read it.'}</p> : (
          <>
            <div className="fb-faces">{FACES.map((f, i) => <button key={f} className={rating === i + 1 ? 'on' : ''} onClick={() => setRating(i + 1)} aria-label={`${i + 1}/5`}>{f}</button>)}</div>
            <div className="fb-cats">{CATS.map(([k, a, b]) => <button key={k} className={cat === k ? 'on' : ''} onClick={() => setCat(k)}>{es ? a : b}</button>)}</div>
            <textarea value={text} maxLength={500} rows={4} onChange={(e) => setText(e.target.value)} placeholder={es ? '¿Qué mejorarías? (máx. 500 caracteres, sin datos personales)' : 'What would you improve? (max 500 chars, no personal data)'} />
            <input className="fb-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={trap} onChange={(e) => setTrap(e.target.value)} />
            <div className="fb-actions">
              {hasServer() && <button className="silver small" disabled={!rating || text.trim().length < 3 || state === 'sending'} onClick={send}>{state === 'sending' ? '…' : es ? 'Enviar' : 'Send'}</button>}
              <a className="silver small" href={issue()} target="_blank" rel="noopener noreferrer">{es ? 'Abrir en GitHub' : 'Open on GitHub'}</a>
              <button className="silver small" onClick={close}>{es ? 'Cerrar' : 'Close'}</button>
            </div>
            {state === 'fail' && <p className="fb-err">{es ? 'No se pudo enviar. Puedes usar GitHub.' : 'Could not send. You can use GitHub.'}</p>}
          </>
        )}
      </div>
    </div>
  );
}
