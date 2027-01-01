"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  BookOpen,
  Building2,
  Compass,
  Database,
  ExternalLink,
  FlaskConical,
  History,
  Home as HomeIcon,
  Layers,
  Moon,
  Play,
  RotateCcw,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { CaseStudy } from "../../../packages/contracts/playbooks";
import {
  buildSearchIndex,
  countMatchesByCategory,
  searchItems,
  type SearchCategory,
  type SearchItem,
} from "./search-index";
import "./command-palette.css";

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  dark: boolean;
  onNavigate: (hash: string) => void;
  onLoadCase: (item: CaseStudy) => void;
  onOpenPlaybook: (playbookId: string) => void;
  onToggleTheme: () => void;
  onResetLab25: () => void;
}

const CATEGORIES: Array<{ id: SearchCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "case", label: "Cases" },
  { id: "playbook", label: "Playbooks" },
  { id: "lab", label: "Labs" },
  { id: "action", label: "Actions" },
];

const RESULT_LIMIT = 40;

function ItemIcon({ item, dark }: { item: SearchItem; dark: boolean }) {
  if (item.kind === "case") {
    return <Building2 size={15} aria-hidden="true" />;
  }
  if (item.kind === "playbook") {
    return <BookOpen size={15} aria-hidden="true" />;
  }
  if (item.kind === "lab") {
    return <FlaskConical size={15} aria-hidden="true" />;
  }

  switch (item.actionId) {
    case "nav-home":
      return <HomeIcon size={15} aria-hidden="true" />;
    case "nav-playbooks":
      return <BookOpen size={15} aria-hidden="true" />;
    case "nav-playground":
      return <Play size={15} aria-hidden="true" />;
    case "nav-catalogue":
      return <Layers size={15} aria-hidden="true" />;
    case "nav-database":
      return <Database size={15} aria-hidden="true" />;
    case "nav-history":
      return <History size={15} aria-hidden="true" />;
    case "toggle-theme":
      return dark ? (
        <Sun size={15} aria-hidden="true" />
      ) : (
        <Moon size={15} aria-hidden="true" />
      );
    case "reset-lab-25":
      return <RotateCcw size={15} aria-hidden="true" />;
    default:
      return <Compass size={15} aria-hidden="true" />;
  }
}

function actionHint(item: SearchItem): string {
  if (item.kind === "case") return "Load ↵";
  if (item.kind === "playbook") return "Open ↵";
  if (item.kind === "lab") return item.runnable ? "Run ↵" : "View ↵";
  return item.actionId === "toggle-theme" || item.actionId === "reset-lab-25"
    ? "Run ↵"
    : "Go ↵";
}

export function CommandPalette({
  open,
  onClose,
  dark,
  onNavigate,
  onLoadCase,
  onOpenPlaybook,
  onToggleTheme,
  onResetLab25,
}: CommandPaletteProps) {
  const index = useMemo(() => buildSearchIndex(), []);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SearchCategory>("all");
  const [activeIndex, setActiveIndex] = useState(0);

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const restoreFocusOnCloseRef = useRef(false);

  const counts = useMemo(
    () => countMatchesByCategory(index, query),
    [index, query],
  );

  const results = useMemo(
    () => searchItems(index, query, category, RESULT_LIMIT),
    [index, query, category],
  );

  const clampedIndex =
    results.length === 0 ? -1 : Math.min(activeIndex, results.length - 1);

  const closeWithRestore = useCallback(() => {
    restoreFocusOnCloseRef.current = true;
    onClose();
  }, [onClose]);

  const closeWithoutRestore = useCallback(() => {
    restoreFocusOnCloseRef.current = false;
    onClose();
  }, [onClose]);

  // Capture focus on open, reset state, and restore focus on cancel close
  useEffect(() => {
    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      restoreFocusOnCloseRef.current = false;
      setQuery("");
      setCategory("all");
      setActiveIndex(0);

      const frame = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }

    if (restoreFocusOnCloseRef.current) {
      restoreFocusOnCloseRef.current = false;
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      if (target && target.isConnected) {
        requestAnimationFrame(() => {
          target.focus({ preventScroll: true });
        });
      }
    }
  }, [open]);

  // Keep active row scrolled into view
  useEffect(() => {
    if (!open || clampedIndex < 0) return;
    const node = rowRefs.current[clampedIndex];
    if (node) {
      node.scrollIntoView({ block: "nearest" });
    }
  }, [open, clampedIndex, results]);

  const executeItem = useCallback(
    (item: SearchItem, openBlog = false) => {
      if (openBlog && item.kind === "case" && item.sourceUrl) {
        window.open(item.sourceUrl, "_blank", "noopener,noreferrer");
        closeWithRestore();
        return;
      }

      if (item.kind === "case" && item.caseStudy) {
        closeWithoutRestore();
        onLoadCase(item.caseStudy);
        return;
      }

      if (item.kind === "playbook" && item.playbookId) {
        closeWithoutRestore();
        onOpenPlaybook(item.playbookId);
        return;
      }

      if (item.kind === "lab") {
        closeWithoutRestore();
        if (item.runnable) {
          onResetLab25();
        } else {
          onNavigate("Catalogue");
        }
        return;
      }

      if (item.kind === "action") {
        switch (item.actionId) {
          case "toggle-theme":
            closeWithRestore();
            onToggleTheme();
            return;
          case "reset-lab-25":
            closeWithoutRestore();
            onResetLab25();
            return;
          case "nav-home":
            closeWithoutRestore();
            onNavigate("");
            return;
          default: {
            const hash = (item.href ?? "#").replace(/^#/, "");
            closeWithoutRestore();
            onNavigate(hash);
            return;
          }
        }
      }
    },
    [
      closeWithRestore,
      closeWithoutRestore,
      onLoadCase,
      onNavigate,
      onOpenPlaybook,
      onResetLab25,
      onToggleTheme,
    ],
  );

  function handleDialogKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeWithRestore();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
      return;
    }

    if (e.key === "Enter") {
      const target = e.target as HTMLElement | null;
      // Let explicit buttons/links handle their own Enter activation
      if (
        target &&
        target !== inputRef.current &&
        (target.tagName === "BUTTON" || target.tagName === "A")
      ) {
        return;
      }
      const activeItem = clampedIndex >= 0 ? results[clampedIndex] : undefined;
      if (activeItem) {
        e.preventDefault();
        executeItem(activeItem, e.shiftKey);
      }
      return;
    }

    if (e.key === "Tab" && panelRef.current) {
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!current || current === first || !panelRef.current.contains(current)) {
          e.preventDefault();
          last.focus();
        }
      } else if (current === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  if (!open) return null;

  const activeItem = clampedIndex >= 0 ? results[clampedIndex] : undefined;
  const activeOptionId = activeItem ? `cp-option-${activeItem.id}` : undefined;
  const showingDefaults = query.trim().length === 0 && category === "all";

  return (
    <div
      className="cp-backdrop"
      data-lenis-prevent=""
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          closeWithRestore();
        }
      }}
    >
      <div
        ref={panelRef}
        className="cp-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Search SystemLab"
        onKeyDown={handleDialogKeyDown}
      >
        <div className="cp-search-bar">
          <Search size={18} className="cp-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="cp-input"
            role="combobox"
            aria-label="Search cases, playbooks, labs, and actions"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="cp-results-list"
            aria-activedescendant={activeOptionId}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search 100 case studies, 20 playbooks, 100 labs, or actions…"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              className="cp-clear-btn"
              aria-label="Clear search query"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="cp-esc-btn"
            aria-label="Close search"
            onClick={closeWithRestore}
          >
            ESC
          </button>
        </div>

        <div
          className="cp-categories"
          role="group"
          aria-label="Filter results by category"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="cp-cat-btn"
              aria-pressed={category === cat.id}
              onClick={() => {
                setCategory(cat.id);
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
            >
              <span>{cat.label}</span>
              <span className="cp-cat-count">{counts[cat.id]}</span>
            </button>
          ))}
        </div>

        <div
          id="cp-results-list"
          className="cp-list"
          role="listbox"
          aria-label="Search results"
          data-lenis-prevent=""
        >
          {results.length === 0 ? (
            <div className="cp-empty" role="status">
              <p>
                No matches for &ldquo;{query.trim()}&rdquo;
                {category !== "all" ? ` in ${category}s` : ""}.
              </p>
              <div className="cp-empty-actions">
                {category !== "all" && (
                  <button
                    type="button"
                    className="cp-empty-btn"
                    onClick={() => {
                      setCategory("all");
                      setActiveIndex(0);
                      inputRef.current?.focus();
                    }}
                  >
                    Search all categories ({counts.all})
                  </button>
                )}
                <button
                  type="button"
                  className="cp-empty-btn"
                  onClick={() => {
                    setQuery("");
                    setCategory("all");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                >
                  Clear search
                </button>
              </div>
            </div>
          ) : (
            <>
              {showingDefaults && (
                <div className="cp-section-label">
                  Featured case studies, playbooks &amp; quick actions
                </div>
              )}
              {results.map((item, idx) => {
                const isActive = idx === clampedIndex;
                return (
                  <div
                    key={item.id}
                    id={`cp-option-${item.id}`}
                    ref={(el) => {
                      rowRefs.current[idx] = el;
                    }}
                    role="option"
                    aria-selected={isActive}
                    className="cp-row"
                    data-active={isActive ? "true" : "false"}
                    onMouseMove={() => {
                      if (activeIndex !== idx) setActiveIndex(idx);
                    }}
                    onClick={() => executeItem(item, false)}
                  >
                    <div className="cp-row-main">
                      <span className="cp-row-icon">
                        <ItemIcon item={item} dark={dark} />
                      </span>
                      <div className="cp-row-copy">
                        <div className="cp-row-title-line">
                          <span className="cp-row-title">{item.title}</span>
                          {item.badge && (
                            <span
                              className="cp-row-badge"
                              data-runnable={item.runnable ? "true" : undefined}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <span className="cp-row-meta">{item.subtitle}</span>
                      </div>
                    </div>

                    <div className="cp-row-actions">
                      {item.kind === "case" && item.sourceUrl && (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cp-blog-btn"
                          title={
                            item.blogTitle
                              ? `Read "${item.blogTitle}"`
                              : "Read engineering blog"
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            closeWithRestore();
                          }}
                        >
                          <span>Blog</span>
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                      {isActive && (
                        <span className="cp-enter-hint" aria-hidden="true">
                          {actionHint(item)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        <footer className="cp-footer">
          <div className="cp-legend">
            <span className="cp-legend-item">
              <kbd className="cp-kbd">↑↓</kbd> navigate
            </span>
            <span className="cp-legend-item">
              <kbd className="cp-kbd">↵</kbd> open / load
            </span>
            <span className="cp-legend-item">
              <kbd className="cp-kbd">⇧↵</kbd> read blog
            </span>
            <span className="cp-legend-item">
              <kbd className="cp-kbd">esc</kbd> close
            </span>
          </div>
          <span className="cp-footer-count">
            {query.trim()
              ? `${counts[category]} ${counts[category] === 1 ? "match" : "matches"}`
              : `${index.length} indexed`}
          </span>
        </footer>
      </div>
    </div>
  );
}
