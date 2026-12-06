import { Check, Circle, MoveUpRight } from 'lucide-react';

function BrandMark() {
  return (
    <div className="auth-brand-lockup">
      <span className="auth-brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M4 7H20M4 12H14M4 17H10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18.5" cy="16.5" r="2.3" fill="#C2D991" />
        </svg>
      </span>
      <span>TaskFlow</span>
    </div>
  );
}

export default function AuthLayout({ eyebrow = 'YOUR SPACE TO FOCUS', title, description, children }) {
  return (
    <div className="auth-screen">
      <aside className="auth-story">
        <BrandMark />
        <div className="auth-story-content">
          <span className="auth-story-eyebrow"><Circle size={7} fill="currentColor" /> {eyebrow}</span>
          <h2>{title}</h2>
          <p>{description}</p>
          <div className="auth-horizons" aria-label="Plan across four time horizons">
            <span><i className="horizon-dot today" />Today</span>
            <span><i className="horizon-dot week" />This week</span>
            <span><i className="horizon-dot month" />This month</span>
            <span><i className="horizon-dot year" />Long term</span>
          </div>
        </div>
        <div className="auth-story-art" aria-hidden="true">
          <span className="auth-orbit orbit-one" />
          <span className="auth-orbit orbit-two" />
          <span className="auth-orbit orbit-three" />
          <span className="auth-art-note"><Check size={14} /> One step at a time</span>
          <span className="auth-art-arrow"><MoveUpRight size={20} /></span>
        </div>
        <div className="auth-story-footer"><span>Plan with intention.</span><span>Make progress that lasts.</span></div>
      </aside>
      <main className="auth-main">
        <div className="auth-mobile-brand"><BrandMark /></div>
        <div className="auth-card-wrap">{children}</div>
        <p className="auth-privacy-note">A calmer way to keep your plans moving <MoveUpRight size={12} /></p>
      </main>
    </div>
  );
}
