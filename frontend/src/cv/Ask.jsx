import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import { skills } from "./data";
import { highlightParts, search, skillShort } from "./search";

const DEMO_QUERY = "AI agents";
const SUGGESTIONS = ["RAG", "Kubernetes", "team lead", "payments", "German", "contact"];

/* ---------- skill map: every skill from the CV as a node, grouped like the Skills section ---------- */

const CENTERS = [
  [160, 125],
  [410, 115],
  [125, 325],
  [290, 300],
  [455, 325],
  [175, 520],
  [415, 515],
];
const spiral = (i) => 20 + 17 * Math.sqrt(i);

const NODES = skills.flatMap((g, gi) => {
  const [cx, cy] = CENTERS[gi % CENTERS.length];
  return g.items.map((item, i) => {
    const r = spiral(i);
    const a = i * 2.39996 + gi * 1.3;
    return {
      item,
      label: skillShort(item),
      group: g.group,
      cx,
      cy,
      x: cx + r * Math.cos(a),
      y: cy + r * Math.sin(a),
      dur: 5 + ((i * 7 + gi * 3) % 5),
      delay: -((i * 13 + gi * 5) % 9),
      fx: ((i % 3) - 1) * 3,
      fy: (((i + gi) % 3) - 1) * 4 || -3,
    };
  });
});

const SkillMap = ({ active, onPick }) => {
  const [hover, setHover] = useState(null);
  const anyActive = active.size > 0;
  return (
    <svg
      viewBox="0 0 580 620"
      overflow="visible"
      role="img"
      aria-label="Map of the skills from this CV, grouped by area. Skills that match the search light up."
      className="h-full w-full select-none"
    >
      {skills.map((g, gi) => {
        const [cx, cy] = CENTERS[gi % CENTERS.length];
        return (
          <text
            key={g.group}
            x={cx}
            y={cy - spiral(g.items.length - 1) - 16}
            textAnchor="middle"
            className="font-cvmono"
            fontSize="10.5"
            letterSpacing="1.4"
            fill="var(--cv-muted)"
          >
            {g.group.toUpperCase()}
          </text>
        );
      })}
      {NODES.map((n) => (
        <line
          key={`l-${n.item}`}
          x1={n.cx}
          y1={n.cy}
          x2={n.x}
          y2={n.y}
          stroke={active.has(n.item) ? "var(--cv-accent)" : "var(--cv-line)"}
          strokeWidth={active.has(n.item) ? 1.4 : 1}
        />
      ))}
      {NODES.map((n) => {
        const on = active.has(n.item);
        const showLabel = on || hover === n.item;
        return (
          <g
            key={n.item}
            className="cv-node"
            style={{ "--dur": `${n.dur}s`, "--delay": `${n.delay}s`, "--fx": `${n.fx}px`, "--fy": `${n.fy}px` }}
            onPointerEnter={() => setHover(n.item)}
            onPointerLeave={() => setHover(null)}
            onClick={() => onPick(n.label)}
          >
            <title>{`${n.item} · ${n.group}`}</title>
            <circle cx={n.x} cy={n.y} r="14" fill="transparent" />
            {on && <circle className="cv-ring" cx={n.x} cy={n.y} r="8" fill="none" stroke="var(--cv-accent)" strokeWidth="1.4" />}
            <circle
              cx={n.x}
              cy={n.y}
              r={on ? 8.5 : hover === n.item ? 8 : 5.5}
              fill={on || hover === n.item ? "var(--cv-accent)" : "var(--cv-muted)"}
              opacity={on || hover === n.item ? 1 : anyActive ? 0.35 : 0.75}
            />
            {showLabel && (
              <text
                x={n.x}
                y={n.y + 23}
                textAnchor="middle"
                fontSize="13"
                fontWeight="600"
                fill="var(--cv-ink)"
                stroke="var(--cv-surface)"
                strokeWidth="4"
                paintOrder="stroke"
                className="font-cvsans"
              >
                {n.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

/* ---------- search panel ---------- */

const Highlighted = ({ text, terms }) =>
  highlightParts(text, terms).map((p, i) =>
    p.hit ? (
      <mark key={i} className="cv-mark">
        {p.t}
      </mark>
    ) : (
      <React.Fragment key={i}>{p.t}</React.Fragment>
    ),
  );

export default function Ask({ onGo }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  const boxRef = useRef(null);
  const touched = useRef(false);
  const inView = useInView(boxRef, { once: true, margin: "-20% 0px" });
  const reduce = useReducedMotion();

  // Types one example query the first time the panel is seen, unless the visitor got there first.
  useEffect(() => {
    if (!inView || touched.current) return undefined;
    if (reduce) {
      setQ(DEMO_QUERY);
      return undefined;
    }
    let i = 0;
    const id = setInterval(() => {
      if (touched.current) return clearInterval(id);
      i += 1;
      setQ(DEMO_QUERY.slice(0, i));
      if (i >= DEMO_QUERY.length) clearInterval(id);
      return undefined;
    }, 85);
    return () => clearInterval(id);
  }, [inView, reduce]);

  // "/" jumps to the search field from anywhere on the page.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      touched.current = true;
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ block: "center" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const { results, total, terms, hitSkills, ms } = useMemo(() => {
    const t0 = performance.now();
    const r = search(q, 4);
    return { results: r.results, total: r.total || 0, terms: r.terms, hitSkills: r.skills, ms: performance.now() - t0 };
  }, [q]);

  const ask = (text) => {
    touched.current = true;
    setQ(text);
  };

  const hasQuery = q.trim().length > 0;

  return (
    <div ref={boxRef} className="cv-card overflow-hidden">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="p-5 sm:p-8">
          <p className="font-cvmono text-[11px] font-medium uppercase tracking-[0.18em] text-cv-accent">Search this CV</p>
          <h2 className="mt-2 font-cvheading text-2xl font-bold leading-tight text-cv-ink sm:text-3xl">
            Looking for something specific?
          </h2>

          <label htmlFor="cv-ask" className="sr-only">
            Search this CV
          </label>
          <div className="mt-5 flex items-center gap-3 rounded-2xl border-2 border-cv-ink bg-cv-bg px-4 py-3 transition-colors focus-within:border-cv-accent">
            <Search className="h-5 w-5 shrink-0 text-cv-muted" aria-hidden="true" />
            <input
              id="cv-ask"
              ref={inputRef}
              value={q}
              onChange={(e) => ask(e.target.value)}
              onFocus={() => {
                touched.current = true;
              }}
              placeholder="A skill, a tool, a topic…"
              autoComplete="off"
              spellCheck="false"
              className="min-w-0 flex-1 bg-transparent font-cvmono text-base text-cv-ink placeholder:text-cv-muted focus:outline-none"
            />
            {hasQuery ? (
              <button
                type="button"
                onClick={() => {
                  ask("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="rounded-md p-1 text-cv-muted hover:text-cv-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="hidden rounded-md border border-cv-line px-1.5 py-0.5 font-cvmono text-xs text-cv-muted sm:block">/</kbd>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => ask(s)}
                className="rounded-full border border-cv-line bg-cv-surface px-3 py-1 font-cvmono text-xs text-cv-muted transition-colors hover:border-cv-accent hover:text-cv-accent"
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-5 min-h-[17rem]" aria-live="polite">
            {!hasQuery && (
              <p className="text-sm leading-relaxed text-cv-muted">
                Type a technology or a topic and jump straight to the part of my CV that covers it. You can also click a dot
                on the skill map.
              </p>
            )}
            {hasQuery && results.length === 0 && (
              <p className="text-sm leading-relaxed text-cv-muted">
                Nothing in this CV matches “{q.trim()}”. Try a technology (Python, AWS, n8n) or a topic (team lead, payments).
              </p>
            )}
            {results.length > 0 && (
              <>
                <p className="font-cvmono text-[11px] text-cv-muted">
                  {total} {total === 1 ? "match" : "matches"} · {ms < 0.1 ? "<0.1" : ms.toFixed(1)} ms · keyword search in
                  your browser, no LLM
                </p>
                <ul className="mt-3 space-y-2">
                  {results.map(({ doc, snippet }, i) => (
                      <motion.li
                        key={doc.anchor}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: i * 0.03 }}
                      >
                        <button
                          type="button"
                          onClick={() => onGo(doc.anchor)}
                          className="group flex w-full items-start gap-3 rounded-xl border border-cv-line bg-cv-raised px-4 py-3 text-left transition-colors hover:border-cv-accent"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block font-cvmono text-[10px] uppercase tracking-[0.16em] text-cv-accent">
                              {doc.section}
                              {doc.meta ? ` · ${doc.meta}` : ""}
                            </span>
                            <span className="mt-0.5 block text-sm font-semibold text-cv-ink">
                              <Highlighted text={doc.title} terms={terms} />
                            </span>
                            <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-cv-muted">
                              <Highlighted text={snippet} terms={terms} />
                            </span>
                          </span>
                          <ArrowRight
                            className="mt-1 h-4 w-4 shrink-0 text-cv-muted transition-transform group-hover:translate-x-1 group-hover:text-cv-accent"
                            aria-hidden="true"
                          />
                        </button>
                      </motion.li>
                    ))}
                </ul>
              </>
            )}
          </div>
        </div>

        <div className="relative hidden border-l border-cv-line bg-cv-raised lg:block">
          <div className="absolute inset-0 px-6 pb-9 pt-6">
            <SkillMap active={hitSkills} onPick={ask} />
          </div>
          <p className="absolute bottom-3 right-4 font-cvmono text-[10px] text-cv-muted">
            {skills.reduce((n, g) => n + g.items.length, 0)} skills · click a dot to search for it
          </p>
        </div>
      </div>
    </div>
  );
}
