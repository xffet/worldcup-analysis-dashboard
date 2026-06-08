"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type QuickJumpItem = {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  type: "team" | "group" | "match";
};

type QuickJumpProps = {
  items: QuickJumpItem[];
  title?: string;
};

function rankItem(item: QuickJumpItem, query: string): number {
  const haystack = `${item.label} ${item.sublabel}`.toLowerCase();
  const index = haystack.indexOf(query);
  if (index === -1) {
    return Number.POSITIVE_INFINITY;
  }
  return index + (item.type === "team" ? 0 : item.type === "group" ? 10 : 20);
}

export function QuickJump({ items, title = "Quick Jump" }: QuickJumpProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        const tagName = target?.tagName?.toLowerCase();
        if (tagName === "input" || tagName === "textarea" || target?.isContentEditable) {
          return;
        }
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return items.slice(0, 10);
    }

    return [...items]
      .map((item) => ({ item, score: rankItem(item, trimmed) }))
      .filter((entry) => Number.isFinite(entry.score))
      .sort((left, right) => left.score - right.score || left.item.label.localeCompare(right.item.label))
      .map((entry) => entry.item)
      .slice(0, 10);
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const navigate = (href: string) => {
    startTransition(() => {
      router.push(href);
    });
    setQuery("");
  };

  return (
    <section className="quick-jump-bar">
      <div className="quick-jump-inline">
        <div className="quick-jump-title">
          <strong>{title}</strong>
          <span>Press /</span>
        </div>
        <label className="quick-jump-input-wrap">
          <input
            ref={inputRef}
            className="quick-jump-input"
            placeholder="Search teams, groups, matches"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActiveIndex((index) => Math.min(index + 1, filteredItems.length - 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIndex((index) => Math.max(index - 1, 0));
              }
              if (event.key === "Enter" && filteredItems[activeIndex]) {
                event.preventDefault();
                navigate(filteredItems[activeIndex].href);
              }
            }}
          />
        </label>
        <div className="quick-jump-meta">
          <span>{isPending ? "Opening..." : "Arrows + Enter"}</span>
        </div>
      </div>
      {query ? (
        <div className="quick-jump-results quick-jump-results-floating">
          {filteredItems.map((item, index) => (
            <button
              className={index === activeIndex ? "quick-jump-result active" : "quick-jump-result"}
              key={item.id}
              onClick={() => navigate(item.href)}
              type="button"
            >
              <span className="quick-jump-type">{item.type}</span>
              <span className="quick-jump-text">
                <strong>{item.label}</strong>
                <small>{item.sublabel}</small>
              </span>
            </button>
          ))}
          {filteredItems.length === 0 ? <div className="empty-panel">No result matched that search.</div> : null}
        </div>
      ) : null}
    </section>
  );
}
