import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CALLS, ITEMS, type Call, type Item } from "@/data/universe";

export const Route = createFileRoute("/")({ component: Board });

const STORAGE = "kinexic-decisions-v1";

const CALL_STYLE: Record<Call, string> = {
  pending: "bg-surface-2 text-muted",
  advance: "bg-accent text-fg",
  adopt: "bg-fg text-bg",
  park: "bg-surface-2 text-fg ring-1 ring-line",
  archive: "bg-bg text-faint ring-1 ring-line",
  personal: "bg-surface-2 text-muted ring-1 ring-line",
  separate: "bg-accent-soft text-fg ring-1 ring-accent",
};

function Board() {
  const [decisions, setDecisions] = useState<Record<string, Call>>({});
  const [filter, setFilter] = useState<Call | "all" | "open">("open");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(ITEMS[0]?.id ?? null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE);
      if (raw) setDecisions(JSON.parse(raw) as Record<string, Call>);
    } catch {
      /* ignore bad local state */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE, JSON.stringify(decisions));
  }, [decisions, ready]);

  function setCall(id: string, call: Call) {
    setDecisions((prev) => {
      const next = { ...prev };
      if (call === "pending") delete next[id];
      else next[id] = call;
      return next;
    });
  }

  function acceptAllRecommended() {
    const next: Record<string, Call> = {};
    for (const item of ITEMS) next[item.id] = item.recommend;
    setDecisions(next);
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ITEMS.filter((item) => {
      const call = decisions[item.id] ?? "pending";
      if (filter === "open" && call !== "pending") return false;
      if (filter !== "all" && filter !== "open" && call !== filter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.aliases.toLowerCase().includes(q) ||
        item.home.toLowerCase().includes(q)
      );
    });
  }, [decisions, filter, query]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { pending: 0 };
    for (const item of ITEMS) {
      const call = decisions[item.id] ?? "pending";
      c[call] = (c[call] ?? 0) + 1;
    }
    return c;
  }, [decisions]);

  const selected = ITEMS.find((item) => item.id === openId) ?? rows[0] ?? null;
  const decided = ITEMS.length - (counts.pending ?? 0);

  return (
    <main className="min-h-screen min-w-0 overflow-x-hidden bg-bg text-fg">
      <header className="border-b border-line px-4 py-5 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs tracking-widest text-accent">KINEXIC · 32 IDEAS</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Decision board</h1>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Ranked universe, one row each. The recommendation is a starting call, not a fact.
              Your choice stays on this device.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div>
              <p className="font-mono text-3xl leading-none">{decided}</p>
              <p className="text-xs text-faint">of {ITEMS.length} decided</p>
            </div>
            <button
              type="button"
              onClick={acceptAllRecommended}
              className="min-h-11 bg-accent px-4 text-sm font-medium text-fg"
            >
              Accept all recommendations
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid min-w-0 max-w-6xl gap-0 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="min-w-0 border-line lg:border-r">
          <div className="sticky top-0 z-10 flex flex-col gap-3 border-b border-line bg-bg px-4 py-3 sm:px-6">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, alias, or home"
              className="min-h-11 w-full border border-line bg-surface px-3 text-sm text-fg outline-none placeholder:text-faint"
            />
            <div className="flex flex-wrap gap-2">
              <FilterChip active={filter === "open"} onClick={() => setFilter("open")} label={`Open ${counts.pending ?? 0}`} />
              <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label="All 32" />
              {CALLS.filter((c) => c.id !== "pending").map((c) => (
                <FilterChip
                  key={c.id}
                  active={filter === c.id}
                  onClick={() => setFilter(c.id)}
                  label={`${c.label} ${counts[c.id] ?? 0}`}
                />
              ))}
            </div>
          </div>

          <ul>
            {rows.map((item) => {
              const call = decisions[item.id] ?? "pending";
              const active = selected?.id === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(item.id)}
                    className={`flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left sm:px-6 ${
                      active ? "bg-surface" : "bg-bg"
                    }`}
                  >
                    <span className="mt-0.5 w-10 shrink-0 font-mono text-sm text-accent">{item.score}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{item.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">{item.home}</span>
                    </span>
                    <span className={`shrink-0 px-2 py-1 text-xs uppercase tracking-wide ${CALL_STYLE[call]}`}>
                      {call}
                    </span>
                  </button>
                </li>
              );
            })}
            {rows.length === 0 && (
              <li className="px-6 py-10 text-sm text-muted">Nothing in this filter.</li>
            )}
          </ul>
        </section>

        <aside className="bg-surface px-4 py-5 sm:px-6 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
          {selected ? (
            <Detail
              item={selected}
              call={decisions[selected.id] ?? "pending"}
              onCall={(call) => setCall(selected.id, call)}
            />
          ) : (
            <p className="text-sm text-muted">Pick a row.</p>
          )}
        </aside>
      </div>
    </main>
  );
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-9 shrink-0 px-3 text-xs ${
        active ? "bg-fg text-bg" : "bg-surface text-muted"
      }`}
    >
      {label}
    </button>
  );
}

function Detail({ item, call, onCall }: { item: Item; call: Call; onCall: (c: Call) => void }) {
  const bars = [
    ["Demand", item.demand, 30],
    ["Revenue", item.revenue, 25],
    ["Ready", item.readiness, 20],
    ["Fit", item.fit, 15],
    ["Ease", item.ease, 10],
  ] as const;

  return (
    <article>
      <p className="font-mono text-xs text-faint">{item.mark} · LAST {item.last}</p>
      <h2 className="mt-1 text-xl font-semibold leading-tight">{item.name}</h2>
      <p className="mt-3 text-sm text-muted">{item.what}</p>

      <p className="mt-4 text-xs uppercase tracking-widest text-faint">Score parts</p>
      <ul className="mt-2 space-y-1.5">
        {bars.map(([label, value, max]) => (
          <li key={label} className="grid grid-cols-[4.5rem_1fr_2.5rem] items-center gap-2 text-xs">
            <span className="text-muted">{label}</span>
            <span className="h-1.5 bg-line">
              <span className="block h-1.5 bg-accent" style={{ width: `${(value / max) * 100}%` }} />
            </span>
            <span className="text-right font-mono text-faint">{value}/{max}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-sm">{item.why}</p>
      <p className="mt-3 text-sm text-muted"><span className="text-fg">Home. </span>{item.home}</p>
      <p className="mt-2 text-xs text-faint">{item.found}</p>
      <p className="mt-2 text-xs text-faint">{item.aliases}</p>

      <div className="mt-5 border border-line bg-bg p-3">
        <p className="text-xs uppercase tracking-widest text-accent">Recommended · {item.recommend}</p>
        <p className="mt-1 text-sm">{item.recommendWhy}</p>
        <button
          type="button"
          onClick={() => onCall(item.recommend)}
          className="mt-3 min-h-11 w-full bg-accent text-sm font-medium text-fg"
        >
          Use this call
        </button>
      </div>

      <p className="mt-5 text-xs uppercase tracking-widest text-faint">Your call</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {CALLS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onCall(c.id)}
            className={`min-h-11 text-xs uppercase tracking-wide ${
              call === c.id ? CALL_STYLE[c.id] : "bg-bg text-muted ring-1 ring-line"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
    </article>
  );
}
