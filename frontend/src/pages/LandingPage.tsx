import { useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  Brush,
  Layers3,
  Menu,
  Palette,
  Sparkles,
  UsersRound,
  X,
} 
from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import ThemeToggle from "../components/common/ThemeToggle";
import TextEffect from "../components/common/TextEffect";

const features = [
  {
    icon: Palette,
    number: "01",
    title: "Give your practice a home",
    description: "Shape a profile around your work, your interests, and the details that make your creative voice yours.",
  },
  {
    icon: UsersRound,
    number: "02",
    title: "Find your kind of people",
    description: "Explore a community of makers across disciplines, and discover perspectives beyond your own.",
  },
  {
    icon: Layers3,
    number: "03",
    title: "Make something together",
    description: "Bring different skills to the same table through shared projects, conversations, and creative challenges.",
  },
];

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const entrance = reduceMotion ? false : { opacity: 0, y: 18 };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="landing-page">
      <header className="landing-header">
        <Link to="/" className="landing-brand" aria-label="Creators Hub home">
          <span className="landing-brand-mark"><Palette size={17} strokeWidth={2.2} /></span>
          <span>creators<span>hub</span><i>.</i></span>
        </Link>

        <nav className="landing-desktop-nav" aria-label="Main navigation">
          <a href="#the-space">The space</a>
          <a href="#our-belief">Our belief</a>
        </nav>

        <div className="landing-header-actions">
          <ThemeToggle />
          <Link to="/login" className="landing-signin">Sign in</Link>
          <Link to="/register" className="landing-header-cta">Join the community <ArrowRight size={15} /></Link>
        </div>

        <button
          type="button"
          className="landing-menu-button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="landing-mobile-nav"
            className="landing-mobile-nav"
            aria-label="Mobile navigation"
            initial={reduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
          >
            <a href="#the-space" onClick={closeMenu}>The space</a>
            <a href="#our-belief" onClick={closeMenu}>Our belief</a>
            <Link to="/login" onClick={closeMenu}>Sign in</Link>
            <Link to="/register" className="landing-mobile-cta" onClick={closeMenu}>Join the community <ArrowRight size={15} /></Link>
          </motion.nav>
        )}
      </AnimatePresence>

      <motion.main
        initial={entrance}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <section className="landing-hero">
          <div className="landing-hero-grid">
            <div className="landing-hero-copy">
              <span className="landing-eyebrow"><Sparkles size={14} /> A home for creative lives</span>
              <h1>
                <span>Make the thing.</span>
                <TextEffect text="Find your people." className="landing-title-accent" />
              </h1>
              <p className="landing-hero-description">
                A creative community for the work, the people, and everything still taking shape.
              </p>
              <div className="landing-hero-actions">
                <Link to="/register" className="landing-primary-cta">
                  Find your place <ArrowRight size={17} />
                </Link>
                <Link to="/explore" className="landing-secondary-cta">
                  Meet the community <ArrowDownRight size={17} />
                </Link>
              </div>
              <div className="landing-note">
                <span className="landing-note-line" />
                <span>For the curious, the courageous, and the still-figuring-it-out.</span>
              </div>
            </div>

            <div className="landing-artwork" role="img" aria-label="Abstract collage in the Creators Hub palette">
              <div className="landing-artwork-wash" />
              <div className="landing-collage-card collage-paper" aria-hidden="true">
                <span className="collage-overline">A CREATIVE PRACTICE</span>
                <span className="collage-serif">in progress</span>
                <span className="collage-rule" />
                <span className="collage-index">IDEAS · PEOPLE · POSSIBILITY</span>
              </div>
              <div className="landing-collage-card collage-canvas" aria-hidden="true">
                <span className="canvas-shape canvas-peach" />
                <span className="canvas-shape canvas-purple" />
                <span className="canvas-shape canvas-coral" />
                <span className="canvas-shape canvas-lime" />
                <Brush className="canvas-mark" size={23} strokeWidth={1.4} />
              </div>
              <div className="landing-collage-card collage-type" aria-hidden="true">
                <span>MAKE</span>
                <span>ROOM</span>
                <i>for wonder</i>
              </div>
              <div className="landing-sticker" aria-hidden="true">
                <Sparkles size={17} />
                <span>YOUR<br />NEXT<br />CHAPTER</span>
              </div>
              <span className="landing-art-caption">A little space to become.</span>
            </div>
          </div>

          <a className="landing-scroll-cue" href="#the-space">
            <span>Take a look around</span><ArrowDownRight size={15} />
          </a>
        </section>

        <section id="the-space" className="landing-space">
          <div className="landing-section-heading">
            <div>
              <span className="landing-eyebrow"><span className="landing-eyebrow-dot" /> THE SPACE</span>
              <h2>More than what you make.<br /><em>Who you make it with.</em></h2>
            </div>
            <p>
              Every creative path looks different. This is a place to share yours, find fresh inspiration, and build connections that go beyond a like.
            </p>
          </div>

          <motion.div
            className="landing-feature-grid"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.18 }}
            variants={{
              hidden: {},
              visible: {
                transition: reduceMotion ? {} : { staggerChildren: 0.1 },
              },
            }}
          >
            {features.map(({ icon: Icon, number, title, description }) => (
              <motion.article
                className="landing-feature-card"
                key={number}
                variants={{
                  hidden: reduceMotion ? {} : { opacity: 0, y: 18 },
                  visible: { opacity: 1, y: 0 },
                }}
                transition={{ duration: reduceMotion ? 0 : 0.42 }}
              >
                <div className="landing-feature-top">
                  <span className="landing-feature-icon"><Icon size={20} strokeWidth={1.7} /></span>
                  <span className="landing-feature-number">{number}</span>
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </motion.article>
            ))}
          </motion.div>
        </section>

        <section id="our-belief" className="landing-belief">
          <span className="belief-spark" aria-hidden="true"><Sparkles size={25} /></span>
          <span className="landing-eyebrow">A THOUGHT TO TAKE WITH YOU</span>
          <h2>Good work grows<br />in <em>good company.</em></h2>
          <p>Bring your whole creative self. There’s room for the first sketch and the finished piece.</p>
          <Link to="/register" className="landing-belief-link">Make yourself at home <ArrowRight size={16} /></Link>
          <span className="belief-orbit belief-orbit-one" aria-hidden="true" />
          <span className="belief-orbit belief-orbit-two" aria-hidden="true" />
        </section>
      </motion.main>

      <footer className="landing-footer">
        <Link to="/" className="landing-brand" aria-label="Creators Hub home">
          <span className="landing-brand-mark"><Palette size={15} strokeWidth={2.2} /></span>
          <span>creators<span>hub</span><i>.</i></span>
        </Link>
        <p>Made for people who make.</p>
        <span>© {new Date().getFullYear()} Creators Hub</span>
      </footer>
    </div>
  );
}
