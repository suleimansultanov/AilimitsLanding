import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MotionConfig, animate, motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bot,
  Check,
  Cloud,
  Copy,
  FileDown,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Moon,
  Phone,
  Server,
  Sun,
  Users,
  Workflow,
} from "lucide-react";
import "./cv.css";
import Ask from "./Ask";
import {
  certifications,
  education,
  experience,
  focus,
  languages,
  lookingFor,
  profile,
  projectGroups,
  skills,
  stats,
  summary,
} from "./data";
import { eduId, jobId, projectId, skillGroupId, skillShort, skillUsage } from "./search";

const TABS = [
  { to: "/", id: "about", label: "About", title: "AI Engineer & Senior Fullstack Developer" },
  { to: "/experience", id: "experience", label: "Experience", title: "Experience" },
  { to: "/projects", id: "projects", label: "Projects", title: "Projects" },
  { to: "/education", id: "education", label: "Education", title: "Education" },
  { to: "/skills", id: "skills", label: "Skills", title: "Skills" },
];

const EASE = [0.22, 1, 0.36, 1];
const [FIRST_NAME, ...REST_NAME] = profile.name.split(" ");
const LAST_NAME = REST_NAME.join(" ");

/* ---------- helpers ---------- */

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Scrolls to a section or a single entry; entries also get a short outline flash.
function focusItem(id, { flash = true, instant = false } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  const isSection = el.tagName === "SECTION";
  el.scrollIntoView({
    behavior: instant || prefersReducedMotion() ? "instant" : "smooth",
    block: isSection ? "start" : "center",
  });
  if (!flash || isSection) return;
  el.classList.remove("cv-flash");
  void el.offsetWidth; // restart the animation
  el.classList.add("cv-flash");
  setTimeout(() => el.classList.remove("cv-flash"), 1900);
}

function useCvTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("cv-theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (e) {
      /* private mode */
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add("cv-theme");
    html.setAttribute("data-cv-theme", theme);
    return () => {
      html.classList.remove("cv-theme");
      html.removeAttribute("data-cv-theme");
    };
  }, [theme]);

  const toggle = useCallback(
    (e) => {
      const next = theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("cv-theme", next);
      } catch (err) {
        /* private mode */
      }
      const apply = () => flushSync(() => setTheme(next));
      if (!document.startViewTransition || prefersReducedMotion()) return apply();
      const html = document.documentElement;
      html.style.setProperty("--vt-x", `${e.clientX}px`);
      html.style.setProperty("--vt-y", `${e.clientY}px`);
      document.startViewTransition(apply);
      return undefined;
    },
    [theme],
  );

  return [theme, toggle];
}

/* ---------- small building blocks ---------- */

const Reveal = ({ children, delay = 0, className = "", as = "div", ...rest }) => {
  const Comp = motion[as];
  return (
    <Comp
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.6, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </Comp>
  );
};

const Eyebrow = ({ children }) => (
  <p className="font-cvmono text-[11px] font-medium uppercase tracking-[0.18em] text-cv-accent">{children}</p>
);

const SectionHead = ({ eyebrow, children, note }) => (
  <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 sm:mb-10">
    <div>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-2 font-cvheading text-4xl font-extrabold leading-none tracking-tight text-cv-ink sm:text-5xl">
        {children}
      </h2>
    </div>
    {note && <p className="max-w-sm text-sm text-cv-muted">{note}</p>}
  </Reveal>
);

const Tag = ({ children }) => (
  <span className="rounded-md border border-cv-line bg-cv-raised px-2 py-0.5 font-cvmono text-[11px] text-cv-muted">
    {children}
  </span>
);

const Bullets = ({ items }) => (
  <ul className="mt-4 space-y-2">
    {items.map((b) => (
      <li key={b} className="flex gap-3 text-[15px] leading-relaxed text-cv-muted">
        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-cv-accent" />
        <span>{b}</span>
      </li>
    ))}
  </ul>
);

// Card that leans towards the mouse and lights its border under the cursor.
const Tilt = ({ children, className = "", max = 5, ...rest }) => {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const onMove = (e) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--x", `${px * 100}%`);
    el.style.setProperty("--y", `${py * 100}%`);
    if (!reduce) {
      el.style.transform = `perspective(1000px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg)`;
    }
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className={`cv-tilt ${className}`} {...rest}>
      {children}
    </div>
  );
};

const CountUp = ({ value }) => {
  const m = value.match(/^([\d.]+)(.*)$/);
  const target = m ? parseFloat(m[1]) : 0;
  const decimals = m ? (m[1].split(".")[1] || "").length : 0;
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? target : 0);

  useEffect(() => {
    if (!inView || reduce) return undefined;
    const controls = animate(0, target, { duration: 1.3, ease: EASE, onUpdate: setN });
    return () => controls.stop();
  }, [inView, reduce, target]);

  if (!m) return value;
  return (
    <span ref={ref} className="tabular-nums">
      {n.toFixed(decimals)}
      {m[2]}
    </span>
  );
};

const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-cv-accent px-5 py-3 text-sm font-semibold text-cv-onaccent transition-transform hover:-translate-y-0.5 active:translate-y-0";
const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-cv-line bg-cv-surface px-5 py-3 text-sm font-semibold text-cv-ink transition-colors hover:border-cv-accent hover:text-cv-accent";
const iconBtn =
  "inline-flex h-11 w-11 items-center justify-center rounded-full border border-cv-line bg-cv-surface text-cv-ink transition-colors hover:border-cv-accent hover:text-cv-accent";

/* ---------- header ---------- */

const Header = ({ active, onNav, theme, onToggleTheme }) => {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.4 });
  return (
    <header className="sticky top-0 z-30 border-b border-cv-line bg-cv-bg">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-8">
        <a
          href="/"
          onClick={(e) => onNav(e, TABS[0])}
          className="flex items-center gap-2.5 font-cvheading text-base font-extrabold tracking-tight text-cv-ink"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cv-ink font-cvmono text-xs font-medium text-cv-bg">
            SS
          </span>
          <span className="hidden md:inline">{profile.name}</span>
        </a>

        <nav
          aria-label="Sections"
          className="no-scrollbar -my-2.5 ml-auto flex min-w-0 gap-0.5 overflow-x-auto pr-4 [mask-image:linear-gradient(90deg,#000_calc(100%-28px),transparent)] sm:pr-0 sm:[mask-image:none]"
        >
          {TABS.map((t) => (
            <a
              key={t.to}
              href={t.to}
              onClick={(e) => onNav(e, t)}
              aria-current={active === t.id ? "page" : undefined}
              className={`relative whitespace-nowrap px-2.5 py-4 text-sm font-medium transition-colors sm:px-3 ${
                active === t.id ? "text-cv-ink" : "text-cv-muted hover:text-cv-ink"
              }`}
            >
              {t.label}
              {active === t.id && (
                <motion.span
                  layoutId="cv-nav-pill"
                  className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-cv-accent"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
            </a>
          ))}
        </nav>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cv-line text-cv-ink transition-colors hover:border-cv-accent hover:text-cv-accent"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
        </button>
        <a
          href={profile.cvPdf}
          download
          className="hidden shrink-0 items-center gap-2 rounded-full bg-cv-ink px-4 py-2 text-sm font-semibold text-cv-bg transition-transform hover:-translate-y-0.5 sm:inline-flex"
        >
          <FileDown className="h-4 w-4" aria-hidden="true" />
          CV (PDF)
        </a>
      </div>
      <motion.div className="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-cv-accent" style={{ scaleX: progress }} />
    </header>
  );
};

/* ---------- hero ---------- */

const NameLine = ({ text, delay }) => (
  <span className="block overflow-hidden pb-[0.08em]">
    <motion.span
      className="block"
      initial={{ y: "105%" }}
      animate={{ y: 0 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {text}
    </motion.span>
  </span>
);

const AvailabilityPill = () => (
  <span className="inline-flex items-center gap-2 rounded-full border border-cv-line bg-cv-surface px-3 py-1.5 text-xs font-semibold text-cv-ink">
    <span className="cv-pulse h-2 w-2 rounded-full bg-cv-ok" />
    Open to full-time roles
  </span>
);

const Hero = () => {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const fade = (delay) => ({
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease: EASE },
  });

  return (
    <div ref={ref} onPointerMove={onMove} className="relative overflow-hidden">
      <div className="cv-halo pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="cv-dots pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14 lg:pb-16">
        <div>
          <motion.div {...fade(0)} className="flex flex-wrap items-center gap-3">
            <img
              src={profile.photo}
              alt=""
              className="h-14 w-14 rounded-2xl object-cover ring-2 ring-cv-accent ring-offset-2 ring-offset-cv-bg lg:hidden"
            />
            <AvailabilityPill />
            <span className="inline-flex items-center gap-1.5 font-cvmono text-xs text-cv-muted">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {profile.location}
            </span>
          </motion.div>

          <h1 className="mt-6 font-cvheading text-[clamp(3.1rem,11vw,7rem)] font-extrabold leading-[0.92] tracking-[-0.035em] text-cv-ink">
            <NameLine text={FIRST_NAME} delay={0.05} />
            <NameLine text={LAST_NAME} delay={0.14} />
          </h1>

          <motion.p {...fade(0.3)} className="mt-5 font-cvheading text-xl font-bold text-cv-accent sm:text-2xl">
            {profile.title}
          </motion.p>
          <motion.p {...fade(0.38)} className="mt-4 max-w-[62ch] text-base leading-relaxed text-cv-muted sm:text-[17px]">
            {summary}
          </motion.p>

          <motion.div {...fade(0.46)} className="mt-7 flex flex-wrap items-center gap-3">
            <a href={profile.cvPdf} download className={btnPrimary}>
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Download CV (PDF)
            </a>
            <a href={`mailto:${profile.email}`} className={btnGhost}>
              <Mail className="h-4 w-4" aria-hidden="true" />
              Get in touch
            </a>
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className={iconBtn}>
              <Linkedin className="h-4 w-4" aria-hidden="true" />
            </a>
            <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className={iconBtn}>
              <Github className="h-4 w-4" aria-hidden="true" />
            </a>
          </motion.div>

          <motion.ul {...fade(0.54)} className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-cv-muted">
            <li className="flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-cv-ok" aria-hidden="true" />
              {profile.workStatus}
            </li>
            <li className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-cv-accent" aria-hidden="true" />
              M.Sc. Computer Science (Big Data &amp; AI), SRH Berlin, 2026
            </li>
          </motion.ul>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
          className="relative mx-auto hidden w-full max-w-sm lg:block"
        >
          <Tilt max={9} className="cv-card cv-spot rounded-[28px] p-3">
            <img
              src={profile.photo}
              alt={profile.name}
              width="800"
              height="800"
              className="aspect-square w-full rounded-[20px] object-cover"
            />
            <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-3">
              <div className="min-w-0">
                <p className="truncate font-cvheading text-base font-bold text-cv-ink">{profile.name}</p>
                <p className="truncate font-cvmono text-[11px] text-cv-muted">{profile.title}</p>
              </div>
              <span className="cv-pulse h-2.5 w-2.5 shrink-0 rounded-full bg-cv-ok" />
            </div>
          </Tilt>
          <div
            className="absolute -left-10 -top-8 flex h-28 w-28 items-center justify-center rounded-full bg-cv-accent text-cv-onaccent shadow-lg"
            aria-hidden="true"
          >
            <svg viewBox="0 0 120 120" className="cv-spin absolute inset-0 h-full w-full">
              <defs>
                <path id="cv-badge-circle" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
              </defs>
              <text className="font-cvmono" fontSize="10" fill="currentColor" textLength="270" lengthAdjust="spacing">
                <textPath href="#cv-badge-circle">OPEN TO FULL-TIME ROLES · GERMANY ·</textPath>
              </text>
            </svg>
            <ArrowUpRight className="h-7 w-7" />
          </div>
        </motion.div>
      </div>
    </div>
  );
};

const Stats = () => (
  <div className="mx-auto max-w-6xl px-4 sm:px-8">
    <dl className="grid grid-cols-2 border-y border-cv-line lg:grid-cols-4">
      {stats.map((s, i) => (
        <Reveal
          key={s.label}
          delay={i * 0.06}
          className={`flex flex-col px-1 py-6 sm:px-6 ${i % 2 ? "border-l border-cv-line pl-5" : ""} ${
            i > 1 ? "border-t border-cv-line lg:border-t-0" : ""
          } ${i === 2 ? "lg:border-l" : ""}`}
        >
          <dt className="order-2 mt-1 text-sm font-semibold text-cv-ink">{s.label}</dt>
          <dd className="order-1 font-cvheading text-5xl font-extrabold tracking-tight text-cv-ink sm:text-6xl">
            <CountUp value={s.value} />
          </dd>
          <dd className="order-3 mt-1 font-cvmono text-[11px] text-cv-muted">{s.note}</dd>
        </Reveal>
      ))}
    </dl>
  </div>
);

const FOCUS_ICONS = [Bot, Server, Cloud, Workflow, Users];

const Focus = () => (
  <div id="focus" className="scroll-mt-24">
    <SectionHead eyebrow="Focus">What I work on</SectionHead>
    <ul className="border-t border-cv-line">
      {focus.map((f, i) => {
        const Icon = FOCUS_ICONS[i % FOCUS_ICONS.length];
        const cut = f.indexOf(": ");
        const head = cut > -1 ? f.slice(0, cut) : f;
        const body = cut > -1 ? f.slice(cut + 2) : "";
        return (
          <Reveal
            as="li"
            key={f}
            delay={i * 0.05}
            className="group grid gap-x-8 gap-y-1 border-b border-cv-line py-5 transition-colors hover:bg-cv-surface sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] sm:px-4"
          >
            <span className="flex items-center gap-3 font-cvheading text-lg font-bold text-cv-ink">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cv-soft text-cv-accent transition-transform group-hover:-rotate-6 group-hover:scale-110">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              {head}
            </span>
            <span className="self-center text-[15px] leading-relaxed text-cv-muted">{body}</span>
          </Reveal>
        );
      })}
    </ul>
  </div>
);

/* ---------- experience ---------- */

const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

// "Aug 2020 – Apr 2022" -> [2020.58, 2022.33]; "present" ends today.
function parseRange(dates, now) {
  const [a, b] = dates.split("–").map((s) => s.trim());
  const point = (s, isEnd) => {
    if (/present/i.test(s)) return now;
    const m = s.match(/([A-Za-z]{3})\s+(\d{4})/);
    if (!m) return now;
    return Number(m[2]) + (MONTHS[m[1]] + (isEnd ? 1 : 0)) / 12;
  };
  return [point(a, false), point(b, true)];
}

const CareerChart = () => {
  const [hover, setHover] = useState(null);
  const today = new Date();
  const now = today.getFullYear() + (today.getMonth() + 1) / 12;
  const rows = experience.map((job) => ({ job, range: parseRange(job.dates, now) }));
  const start = Math.min(...rows.map((r) => r.range[0])) - 0.15;
  const end = now + 0.15;
  const pct = (v) => ((v - start) / (end - start)) * 100;
  const years = [];
  for (let y = Math.ceil(start); y <= Math.floor(end); y += 1) years.push(y);

  return (
    <Reveal className="cv-card p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-cvheading text-lg font-bold text-cv-ink">Career at a glance</p>
        <p className="font-cvmono text-[11px] text-cv-muted">Select a bar to jump to the role</p>
      </div>

      <div className="mt-5 sm:grid sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-x-4">
        <div className="hidden sm:block" />
        <div className="relative h-5" aria-hidden="true">
          {years.map((y) => (
            <span
              key={y}
              className="absolute -translate-x-1/2 font-cvmono text-[10px] text-cv-muted"
              style={{ left: `${pct(y)}%` }}
            >
              {`’${String(y).slice(2)}`}
            </span>
          ))}
        </div>

        {rows.map(({ job, range }, i) => {
          const current = /present/i.test(job.dates);
          const on = hover === i;
          return (
            <React.Fragment key={job.org}>
              <div className="mt-3 flex items-baseline justify-between gap-2 sm:mt-0 sm:block sm:self-center sm:py-1.5">
                <p className={`truncate text-sm font-semibold transition-colors ${on ? "text-cv-accent" : "text-cv-ink"}`}>
                  {job.org}
                </p>
                <p className="shrink-0 font-cvmono text-[10px] text-cv-muted">{job.dates}</p>
              </div>
              <div className="relative h-9 sm:my-1.5">
                {years.map((y) => (
                  <span
                    key={y}
                    className="absolute inset-y-0 w-px bg-cv-line"
                    style={{ left: `${pct(y)}%` }}
                    aria-hidden="true"
                  />
                ))}
                <motion.button
                  type="button"
                  onClick={() => focusItem(jobId(job))}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  aria-label={`${job.role}, ${job.org}, ${job.dates}. Jump to this role.`}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.1 + i * 0.08, ease: EASE }}
                  style={{ left: `${pct(range[0])}%`, width: `${pct(range[1]) - pct(range[0])}%`, originX: 0 }}
                  className={`absolute inset-y-1 flex items-center overflow-hidden rounded-lg px-2.5 text-left transition-colors ${
                    on ? "bg-cv-accent text-cv-onaccent" : current ? "bg-cv-ink text-cv-bg" : "bg-cv-soft text-cv-ink"
                  }`}
                >
                  {pct(range[1]) - pct(range[0]) > 12 && (
                    <span className="hidden truncate text-xs font-semibold sm:inline">{job.role}</span>
                  )}
                  {current && <span className="cv-pulse ml-auto h-2 w-2 shrink-0 rounded-full bg-cv-ok" />}
                </motion.button>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </Reveal>
  );
};

const Experience = () => {
  const listRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 75%", "end 55%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });

  return (
    <section id="experience" className="scroll-mt-20 py-14 sm:py-20">
      <SectionHead eyebrow="Career">Experience</SectionHead>
      <CareerChart />

      <ol ref={listRef} className="relative mt-10 space-y-6 pl-7 sm:pl-10">
        <span className="absolute bottom-0 left-[5px] top-0 w-0.5 rounded-full bg-cv-line sm:left-[9px]" aria-hidden="true" />
        <motion.span
          className="absolute bottom-0 left-[5px] top-0 w-0.5 origin-top rounded-full bg-cv-accent sm:left-[9px]"
          style={{ scaleY: fill }}
          aria-hidden="true"
        />
        {experience.map((job) => (
          <Reveal as="li" key={job.org + job.dates} className="relative">
            <span
              className="absolute -left-7 top-8 h-3 w-3 rounded-full border-2 border-cv-accent bg-cv-bg sm:-left-10 sm:h-5 sm:w-5 sm:border-[3px]"
              aria-hidden="true"
            />
            <article id={jobId(job)} className="cv-card cv-spot scroll-mt-24 p-6 sm:p-8" onPointerMove={spot}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-cvheading text-xl font-bold text-cv-ink sm:text-2xl">{job.role}</h3>
                  <p className="mt-1 text-sm font-semibold text-cv-accent">
                    {job.org} <span className="font-normal text-cv-muted">· {job.place}</span>
                  </p>
                </div>
                <span className="w-fit shrink-0 rounded-full border border-cv-line bg-cv-raised px-3 py-1 font-cvmono text-xs text-cv-muted">
                  {job.dates}
                </span>
              </div>
              <Bullets items={job.bullets} />
              <div className="mt-5 flex flex-wrap gap-2">
                {job.tags.map((t) => (
                  <Tag key={t}>{t}</Tag>
                ))}
              </div>
            </article>
          </Reveal>
        ))}
      </ol>
    </section>
  );
};

// Feeds the cursor position to the .cv-spot glow.
function spot(e) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
}

/* ---------- projects ---------- */

const ProjectLink = ({ link }) => {
  if (!link) return null;
  const cls = "group/link inline-flex items-center gap-1.5 text-sm font-semibold text-cv-accent";
  if (link.to) {
    return (
      <Link to={link.to} className={cls}>
        {link.label} <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" aria-hidden="true" />
      </Link>
    );
  }
  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
      {link.label}{" "}
      <ArrowUpRight
        className="h-4 w-4 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
        aria-hidden="true"
      />
    </a>
  );
};

const ProjectCard = ({ p }) => (
  <Tilt id={projectId(p)} max={p.featured ? 2.5 : 5} className="cv-card cv-spot flex h-full scroll-mt-24 flex-col p-6 sm:p-7">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h3 className="font-cvheading text-xl font-bold text-cv-ink sm:text-2xl">{p.name}</h3>
        <p className="mt-0.5 text-sm text-cv-muted">{p.tagline}</p>
      </div>
      {p.featured && (
        <span className="shrink-0 rounded-full bg-cv-accent px-2.5 py-1 font-cvmono text-[10px] font-medium uppercase tracking-wider text-cv-onaccent">
          Own product
        </span>
      )}
    </div>
    <p className="mt-3 font-cvmono text-[11px] uppercase tracking-wider text-cv-accent">{p.meta}</p>
    <p className={`mt-3 flex-1 text-[15px] leading-relaxed text-cv-muted ${p.featured ? "max-w-[68ch]" : ""}`}>{p.text}</p>
    <div className="mt-4 flex flex-wrap gap-2">
      {p.tags.map((t) => (
        <Tag key={t}>{t}</Tag>
      ))}
    </div>
    {(p.link || p.contact) && (
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        <ProjectLink link={p.link} />
        {p.contact && (
          <a href={`mailto:${p.contact}`} className="inline-flex items-center gap-2 text-sm text-cv-muted hover:text-cv-accent">
            <Mail className="h-4 w-4" aria-hidden="true" />
            {p.contact}
          </a>
        )}
      </div>
    )}
  </Tilt>
);

const Projects = () => (
  <section id="projects" className="scroll-mt-20 py-14 sm:py-20">
    <SectionHead eyebrow="Selected work">Projects</SectionHead>
    <div className="space-y-12">
      {projectGroups.map((g) => (
        <div key={g.title}>
          <Reveal className="mb-4 flex items-center gap-4">
            <h3 className="font-cvmono text-xs font-medium uppercase tracking-[0.18em] text-cv-muted">{g.title}</h3>
            <span className="h-px flex-1 bg-cv-line" aria-hidden="true" />
          </Reveal>
          <div className={`grid gap-5 ${g.projects.length > 1 ? "md:grid-cols-2" : ""}`}>
            {g.projects.map((p, i) => (
              <Reveal
                key={p.name}
                delay={(i % 2) * 0.08}
                className={`h-full ${g.projects.length % 2 && i === g.projects.length - 1 ? "md:col-span-2" : ""}`}
              >
                <ProjectCard p={p} />
              </Reveal>
            ))}
          </div>
        </div>
      ))}
    </div>
  </section>
);

/* ---------- education ---------- */

const Education = () => (
  <section id="education" className="scroll-mt-20 py-14 sm:py-20">
    <SectionHead eyebrow="Academic">Education</SectionHead>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        {education.map((e, i) => (
          <Reveal key={e.degree} delay={i * 0.06}>
            <article id={eduId(i)} className="cv-card cv-spot scroll-mt-24 p-6 sm:p-8" onPointerMove={spot}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <h3 className="font-cvheading text-xl font-bold text-cv-ink">{e.degree}</h3>
                <span className="w-fit shrink-0 rounded-full border border-cv-line bg-cv-raised px-3 py-1 font-cvmono text-xs text-cv-muted">
                  {e.dates}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-cv-accent">{e.school}</p>
              {e.details.length > 0 && <Bullets items={e.details} />}
            </article>
          </Reveal>
        ))}
      </div>

      <div className="space-y-5">
        <Reveal delay={0.08}>
          <div id="languages" className="cv-card scroll-mt-24 p-6 sm:p-7">
            <Eyebrow>Languages</Eyebrow>
            <dl className="mt-3 divide-y divide-cv-line">
              {languages.map((l) => (
                <div key={l.name} className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="font-cvheading text-lg font-bold text-cv-ink">{l.name}</dt>
                  <dd className="text-right text-sm text-cv-muted">{l.level}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
        <Reveal delay={0.14}>
          <div id="certifications" className="cv-card scroll-mt-24 p-6 sm:p-7">
            <Eyebrow>Certifications</Eyebrow>
            <ul className="mt-3 divide-y divide-cv-line">
              {certifications.map((c) => (
                <li key={c.name} className="py-2.5">
                  <p className="font-semibold text-cv-ink">{c.name}</p>
                  <p className="text-sm text-cv-muted">{c.issuer}</p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </div>
  </section>
);

/* ---------- skills ---------- */

const Skills = () => {
  const [sel, setSel] = useState("RAG (pgvector, embeddings)");
  const used = skillUsage[sel] || [];

  return (
    <section id="skills" className="scroll-mt-20 py-14 sm:py-20">
      <SectionHead eyebrow="Stack" note="Skills with a dot are linked to the roles and projects where I used them. Select one to see where.">
        Skills
      </SectionHead>

      <Reveal className="sticky top-[58px] z-10 mb-5 rounded-2xl border border-cv-accent bg-cv-surface px-4 py-3 shadow-lg sm:px-5" aria-live="polite">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="font-cvheading text-base font-bold text-cv-ink">{skillShort(sel)}</span>
          <span className="font-cvmono text-[11px] uppercase tracking-wider text-cv-muted">used in</span>
          {used.map((u) => (
            <button
              key={u.anchor}
              type="button"
              onClick={() => focusItem(u.anchor)}
              className="inline-flex items-center gap-1.5 rounded-full bg-cv-soft px-3 py-1 text-xs font-semibold text-cv-accent transition-transform hover:-translate-y-0.5"
            >
              <span className="font-cvmono text-[10px] font-normal uppercase tracking-wider text-cv-muted">{u.section}</span>
              {u.title}
            </button>
          ))}
        </div>
      </Reveal>

      <div className="grid gap-5 md:grid-cols-2">
        {skills.map((g, gi) => (
          <Reveal key={g.group} delay={(gi % 2) * 0.06}>
            <div id={skillGroupId(g)} className="cv-card h-full scroll-mt-40 p-6">
              <h3 className="font-cvheading text-lg font-bold text-cv-ink">{g.group}</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {g.items.map((item) => {
                  const linked = (skillUsage[item] || []).length > 0;
                  const on = sel === item;
                  const base = "rounded-lg border px-2.5 py-1 text-sm transition-colors";
                  if (!linked) {
                    return (
                      <span key={item} className={`${base} border-cv-line bg-cv-raised font-medium text-cv-ink`}>
                        {item}
                      </span>
                    );
                  }
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSel(item)}
                      className={`${base} inline-flex items-center gap-2 font-medium ${
                        on
                          ? "border-cv-accent bg-cv-accent text-cv-onaccent"
                          : "border-cv-line bg-cv-raised text-cv-ink hover:border-cv-accent hover:text-cv-accent"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${on ? "bg-cv-onaccent" : "bg-cv-accent"}`} />
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
};

/* ---------- contact ---------- */

const Contact = () => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      window.location.href = `mailto:${profile.email}`;
    }
  };
  const row = "flex items-center gap-3 py-3 text-[15px] text-cv-ink transition-colors hover:text-cv-accent";

  return (
    <section id="contact" className="scroll-mt-20 pb-14 pt-6 sm:pb-20">
      <Reveal className="cv-card cv-spot overflow-hidden p-6 sm:p-10" onPointerMove={spot}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <Eyebrow>Next step</Eyebrow>
            <h2 className="mt-2 font-cvheading text-5xl font-extrabold leading-[0.95] tracking-tight text-cv-ink sm:text-7xl">
              Let’s talk.
            </h2>
            <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-cv-muted sm:text-lg">
              <span className="font-semibold text-cv-ink">Looking for:</span> {lookingFor}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={`mailto:${profile.email}`} className={btnPrimary}>
                <Mail className="h-4 w-4" aria-hidden="true" />
                Write an email
              </a>
              <a href={profile.cvPdf} download className={btnGhost}>
                <FileDown className="h-4 w-4" aria-hidden="true" />
                Download CV (PDF)
              </a>
            </div>
          </div>

          <ul className="divide-y divide-cv-line self-center">
            <li className="flex items-center justify-between gap-3">
              <a href={`mailto:${profile.email}`} className={`${row} min-w-0`}>
                <Mail className="h-4 w-4 shrink-0 text-cv-accent" aria-hidden="true" />
                <span className="truncate">{profile.email}</span>
              </a>
              <button
                type="button"
                onClick={copy}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-cv-line px-3 py-1 font-cvmono text-[11px] text-cv-muted transition-colors hover:border-cv-accent hover:text-cv-accent"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-cv-ok" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
              </button>
            </li>
            <li>
              <a href={`mailto:${profile.founderEmail}`} className={row}>
                <Mail className="h-4 w-4 shrink-0 text-cv-accent" aria-hidden="true" />
                <span className="min-w-0 truncate">{profile.founderEmail}</span>
                <span className="font-cvmono text-[11px] text-cv-muted">AILIMITS</span>
              </a>
            </li>
            <li>
              <a href={profile.phoneHref} className={row}>
                <Phone className="h-4 w-4 shrink-0 text-cv-accent" aria-hidden="true" />
                {profile.phone}
              </a>
            </li>
            <li>
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={row}>
                <Linkedin className="h-4 w-4 shrink-0 text-cv-accent" aria-hidden="true" />
                LinkedIn
                <ArrowUpRight className="ml-auto h-4 w-4 text-cv-muted" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a href={profile.github} target="_blank" rel="noopener noreferrer" className={row}>
                <Github className="h-4 w-4 shrink-0 text-cv-accent" aria-hidden="true" />
                GitHub
                <ArrowUpRight className="ml-auto h-4 w-4 text-cv-muted" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Pegnitz%2C%20Germany"
                target="_blank"
                rel="noopener noreferrer"
                className={row}
              >
                <MapPin className="h-4 w-4 shrink-0 text-cv-accent" aria-hidden="true" />
                {profile.location}
              </a>
            </li>
          </ul>
        </div>
      </Reveal>
    </section>
  );
};

/* ---------- page ---------- */

export default function CvSite() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : "/";
  const tab = TABS.find((t) => t.to === path) || TABS[0];
  const [theme, toggleTheme] = useCvTheme();
  const [active, setActive] = useState(tab.id);
  const firstRun = useRef(true);

  const scrollToTab = useCallback((t, instant) => {
    if (t.to === "/") {
      window.scrollTo({ top: 0, behavior: instant || prefersReducedMotion() ? "instant" : "smooth" });
    } else {
      focusItem(t.id, { instant });
    }
  }, []);

  // Each tab keeps its own URL (/experience, /projects, …) and scrolls to its section.
  useEffect(() => {
    document.title = path === "/" ? `${profile.name} — ${tab.title}` : `${tab.title} — ${profile.name}`;
    if (firstRun.current) {
      firstRun.current = false;
      if (tab.to !== "/") scrollToTab(tab, true);
      return;
    }
    scrollToTab(tab, false);
  }, [path, tab, scrollToTab]);

  // Highlight the tab of the section that is in the middle of the screen.
  useEffect(() => {
    const els = ["about", "experience", "projects", "education", "skills", "contact"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) setActive(en.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const onNav = (e, t) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    if (t.to === path) scrollToTab(t, false);
    else navigate(t.to);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="cv-root relative min-h-screen bg-cv-bg font-cvsans text-cv-ink antialiased">
        <a
          href="#experience"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cv-ink focus:px-4 focus:py-2 focus:text-cv-bg"
        >
          Skip to experience
        </a>
        <Header active={active} onNav={onNav} theme={theme} onToggleTheme={toggleTheme} />

        <main>
          <section id="about">
            <Hero />
            <Stats />
            <div className="mx-auto max-w-6xl space-y-14 px-4 pt-12 sm:space-y-20 sm:px-8 sm:pt-16">
              <Reveal>
                <Ask onGo={focusItem} />
              </Reveal>
              <Focus />
            </div>
          </section>

          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <Experience />
            <Projects />
            <Education />
            <Skills />
            <Contact />
          </div>
        </main>

        <footer className="border-t border-cv-line">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 font-cvmono text-xs text-cv-muted sm:px-8">
            <span>© 2026 {profile.name} · suleimansultanov.com</span>
            <a href="/" onClick={(e) => onNav(e, TABS[0])} className="hover:text-cv-accent">
              Back to top ↑
            </a>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
