import type { ReactNode } from "react";
import { ArrowUpRight, Palette, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import ThemeToggle from "../../../components/common/ThemeToggle";
import TextEffect from "../../../components/common/TextEffect";

interface AuthLayoutProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  compact?: boolean;
}

export default function AuthLayout({
  eyebrow,
  title,
  description,
  children,
  compact = false,
}: AuthLayoutProps) {
  const reduceMotion = useReducedMotion();

  return (
    <main className="auth-page">
      <section className="auth-art-panel" aria-label="Creators Hub creative community">
        <div className="auth-art-grain" />
        <Link to="/" className="auth-brand" aria-label="Creators Hub home">
          <span className="brand-symbol"><Palette size={19} strokeWidth={2.2} /></span>
          <span>creators<span className="brand-word-accent">hub</span></span>
          <span className="brand-period">.</span>
        </Link>

        <div className="auth-art-copy">
          <span className="art-kicker"><Sparkles size={14} /> A place for what you make</span>
          <h2>Make room<br />for <em>your kind</em><br />of magic.</h2>
          <p>Find your people. Give your ideas a home. See where a creative life can take you.</p>
        </div>

        <div className="art-stage" aria-hidden="true">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-shape art-shape-peach" />
          <div className="art-shape art-shape-purple" />
          <div className="art-shape art-shape-coral" />
          <div className="art-shape art-shape-lime" />
          <span className="art-note note-top">IDEAS IN GOOD COMPANY</span>
          <span className="art-note note-bottom">EST. FOR THE CURIOUS — 2025</span>
          <span className="art-stamp">CH<br /><i>✳</i></span>
        </div>

        <div className="art-footer">
          <span>For the makers, the dreamers, the doers.</span>
          <span className="art-footer-mark">01 / 04</span>
        </div>
      </section>

      <section className={`auth-form-panel ${compact ? "is-compact" : ""}`}>
        <div className="auth-panel-top">
          <Link to="/" className="auth-back-link"><ArrowUpRight size={15} /> Back to home</Link>
          <ThemeToggle />
        </div>
        <motion.div
          className="auth-form-content"
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.42 }}
        >
          <div className="auth-mobile-brand">
            <span className="brand-symbol"><Palette size={17} /></span>
            <span>creators<span className="brand-word-accent">hub</span><span className="brand-period">.</span></span>
          </div>
          <div className="auth-heading">
            <span className="auth-eyebrow">{eyebrow}</span>
            <h1><TextEffect text={title} /></h1>
            <p>{description}</p>
          </div>
          {children}
        </motion.div>
        <footer className="auth-panel-footer">
          <span>Thoughtfully made for people who make.</span>
          <span>© {new Date().getFullYear()} Creators Hub</span>
        </footer>
      </section>
    </main>
  );
}
