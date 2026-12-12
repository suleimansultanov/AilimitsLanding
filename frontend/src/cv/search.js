// Small in-browser keyword search over the CV texts in data.js.
// No network and no LLM: it only finds and ranks what is already written on the page.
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
  summary,
} from "./data";

export const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const jobId = (job) => `job-${slug(job.org)}`;
export const projectId = (p) => `project-${slug(p.name)}`;
export const eduId = (i) => `edu-${i}`;
export const skillGroupId = (g) => `skills-${slug(g.group)}`;
export const skillShort = (item) => item.split(" (")[0];

const allProjects = projectGroups.flatMap((g) => g.projects);

/* ---------- corpus ---------- */

const DOCS = [
  {
    anchor: "about",
    section: "About",
    title: profile.title,
    lines: [summary],
    keywords: "about summary profile",
  },
  {
    anchor: "focus",
    section: "About",
    title: "What I work on",
    lines: focus,
    keywords: "focus",
  },
  ...experience.map((job) => ({
    anchor: jobId(job),
    section: "Experience",
    title: `${job.role} · ${job.org}`,
    short: job.org,
    meta: job.dates,
    lines: job.bullets,
    keywords: `${job.tags.join(" · ")} · ${job.place}`,
  })),
  ...allProjects.map((p) => ({
    anchor: projectId(p),
    section: "Projects",
    title: `${p.name} · ${p.tagline}`,
    short: p.name,
    meta: p.meta,
    lines: [p.text],
    keywords: p.tags.join(" · "),
  })),
  ...education.map((e, i) => ({
    anchor: eduId(i),
    section: "Education",
    title: e.degree,
    short: e.degree,
    meta: e.dates,
    lines: [e.school, ...e.details],
    keywords: "education degree university master bachelor msc bsc thesis study",
  })),
  {
    anchor: "certifications",
    section: "Education",
    title: "Certifications",
    lines: certifications.map((c) => `${c.name} (${c.issuer})`),
    keywords: "certificate course",
  },
  {
    anchor: "languages",
    section: "Education",
    title: `Languages: ${languages.map((l) => l.name).join(", ")}`,
    lines: [languages.map((l) => `${l.name}: ${l.level}`).join(" · ")],
    keywords: "language speak",
  },
  ...skills.map((g) => ({
    anchor: skillGroupId(g),
    section: "Skills",
    title: g.group,
    lines: [g.items.join(" · ")],
    keywords: "skill stack",
  })),
  {
    anchor: "contact",
    section: "Contact",
    title: "Contact and availability",
    lines: [
      `Email: ${profile.email}`,
      `Phone: ${profile.phone}`,
      `Location: ${profile.location}`,
      profile.workStatus,
      lookingFor,
    ],
    fallback: `${profile.email} · ${profile.phone} · ${profile.location}`,
    keywords: "contact email mail phone call reach linkedin github location based visa permit hire availability relocation",
  },
];

/* ---------- query parsing ---------- */

const STOP = new Set(
  "a an the of in on at to for with and or do does did you your have has had any what where how is are was were about tell me he his i can know worked work use used using experience suleiman sultanov".split(
    " ",
  ),
);

const SYN = {
  k8s: ["kubernetes"],
  ts: ["typescript"],
  ml: ["machine learning"],
  lead: ["led", "team lead"],
  leader: ["led", "team lead"],
  leadership: ["led", "team lead"],
  payment: ["stripe", "paypal"],
  ios: ["swift"],
  mobile: ["swift", "ios"],
  cloud: ["aws", "gcp"],
  agentic: ["agent"],
  deutsch: ["german"],
};

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Short terms (AI, AWS, C#) must match a whole word; longer ones match as a word prefix.
const alt = (term) => (term.length <= 3 ? `${esc(term)}s?(?![a-z0-9])` : `${esc(term)}[a-z0-9]*`);
const termRe = (term) => new RegExp(`(^|[^a-z0-9])(${alt(term)})`, "i");

export function parseQuery(q) {
  const tokens = (q.toLowerCase().match(/[a-z0-9#+.]+/g) || [])
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t && !STOP.has(t));
  return tokens.map((tok) => {
    const base = tok.length > 3 && tok.endsWith("s") && !tok.endsWith("ss") ? tok.slice(0, -1) : tok;
    return [base, ...(SYN[tok] || SYN[base] || [])];
  });
}

export function highlightParts(text, terms) {
  if (!terms.length) return [{ t: text }];
  const sorted = [...terms].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(^|[^a-z0-9])(${sorted.map(alt).join("|")})`, "gi");
  const out = [];
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    const start = m.index + m[1].length;
    if (start > last) out.push({ t: text.slice(last, start) });
    out.push({ t: m[2], hit: true });
    last = start + m[2].length;
    if (m[0].length === 0) re.lastIndex += 1;
  }
  if (last < text.length) out.push({ t: text.slice(last) });
  return out;
}

/* ---------- search ---------- */

export function search(q, limit = 5) {
  const groups = parseQuery(q);
  const terms = groups.flat();
  if (!groups.length) return { results: [], terms, skills: new Set() };

  const scored = [];
  for (const doc of DOCS) {
    let groupsHit = 0;
    let score = 0;
    const lineHits = doc.lines.map(() => 0);
    for (const group of groups) {
      let best = 0;
      const seen = new Set();
      for (const term of group) {
        const re = termRe(term);
        if (re.test(doc.title)) best = Math.max(best, 3);
        if (re.test(doc.keywords)) best = Math.max(best, 2);
        doc.lines.forEach((line, i) => {
          if (re.test(line)) {
            seen.add(i);
            best = Math.max(best, 1);
          }
        });
      }
      seen.forEach((i) => (lineHits[i] += 1));
      if (best) {
        groupsHit += 1;
        score += best + Math.min(seen.size, 3) * 0.25;
      }
    }
    if (!groupsHit) continue;
    const bestLine = lineHits.indexOf(Math.max(...lineHits));
    const snippet = Math.max(...lineHits) > 0 ? doc.lines[bestLine] : doc.fallback || doc.lines[0];
    scored.push({ doc, groupsHit, score, snippet });
  }
  scored.sort((a, b) => b.groupsHit - a.groupsHit || b.score - a.score);

  const hitSkills = new Set();
  for (const g of skills) {
    for (const item of g.items) {
      if (terms.some((t) => termRe(t).test(item))) hitSkills.add(item);
    }
  }
  return { results: scored.slice(0, limit), total: scored.length, terms, skills: hitSkills };
}

/* ---------- "where did I use this skill" ---------- */

// Search terms for skills whose label on the page differs from how the CV texts name them.
const SKILL_TERMS = {
  "AI agents": ["AI agent", "AI-agent"],
  "C# / ASP.NET Core": ["C#", "ASP.NET"],
  "SVMs and kernel methods": ["SVM"],
  "Inngest background jobs": ["Inngest"],
  "REST APIs": ["REST API"],
  Microservices: ["microservice"],
  "Google Workspace": ["Google Workspace", "Google Drive", "Gmail"],
};

const USAGE_DOCS = DOCS.filter((d) => ["Experience", "Projects"].includes(d.section) || d.anchor.startsWith("edu-"));

export const skillUsage = (() => {
  const map = {};
  for (const g of skills) {
    for (const item of g.items) {
      const res = (SKILL_TERMS[item] || [skillShort(item)]).map(termRe);
      map[item] = USAGE_DOCS.filter((d) => {
        const hay = `${d.title} · ${d.keywords} · ${d.lines.join(" · ")}`;
        return res.some((re) => re.test(hay));
      }).map((d) => ({ anchor: d.anchor, section: d.section, title: d.short || d.title }));
    }
  }
  return map;
})();
