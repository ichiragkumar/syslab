"use client";
import { useState, useEffect, useLayoutEffect, useCallback } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { Layers3, Moon, Search, Sun } from "lucide-react";
import { MotionConfig } from "motion/react";
import { Home } from "./home";
import { Catalogue } from "./catalogue";
import { Playbooks } from "./playbooks";
import { CommandPalette } from "./command-palette";
import type { Run } from "../../../packages/contracts";
import type { CaseStudy } from "../../../packages/contracts/playbooks";
import { Lab, Comparison } from "./lab";
import { api, useStored } from "./state";
import { useSmoothScroll } from "./smooth-scroll";

const links = ["Catalogue", "Playbooks", "Playground", "History"] as const;

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest(".monaco-editor"));
}

export default function Page() {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </QueryClientProvider>
  );
}

function App() {
  const [page, setPage] = useState("");
  const [theme, setTheme] = useStored("theme", "light");
  const [selected, setSelected] = useState<Run>();
  const [activeCase, setActiveCase] = useState<CaseStudy>();
  const [initialPlaybookId, setInitialPlaybookId] = useState<string>();
  const [searchOpen, setSearchOpen] = useState(false);
  const [isMac, setIsMac] = useState(true);

  const history = useQuery({
    queryKey: ["runs"],
    queryFn: () => api<Run[]>("/experiments"),
    enabled: ["Playground", "History", "Database"].includes(page),
    refetchInterval: page === "History" ? 5000 : false,
  });

  useLayoutEffect(() => {
    const update = () => {
      const slug = window.location.hash.slice(1);
      setPage(
        [...links, "Database"].find(
          (key) => key.toLowerCase() === slug.toLowerCase(),
        ) ?? "",
      );
    };
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  useSmoothScroll(page);

  useLayoutEffect(() => {
    document.querySelector("main")?.focus({ preventScroll: true });
  }, [page]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const platform =
      navigator.platform ||
      (navigator as Navigator & { userAgentData?: { platform?: string } })
        .userAgentData?.platform ||
      navigator.userAgent;
    if (!/mac|iphone|ipad|ipod/i.test(platform)) {
      setIsMac(false);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
        return;
      }
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !searchOpen &&
        !isEditableElement(e.target)
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  const dark = theme === "dark";
  const opposite = dark ? "light" : "dark";

  const handleLoadCase = useCallback((item: CaseStudy) => {
    setSelected(undefined);
    setActiveCase(item);
    window.location.hash = "Playground";
  }, []);

  const handleOpenPlaybook = useCallback((playbookId: string) => {
    setInitialPlaybookId(playbookId);
    window.location.hash = "Playbooks";
  }, []);

  const handleNavigate = useCallback((hash: string) => {
    if (!hash) {
      if (window.location.hash) {
        window.location.hash = "";
      } else {
        setPage("");
      }
      return;
    }
    window.location.hash = hash;
  }, []);

  const handleResetLab25 = useCallback(() => {
    setSelected(undefined);
    setActiveCase(undefined);
    window.location.hash = "Playground";
  }, []);

  return (
    <div data-theme={theme} className="shell">
      <header className="bar">
        <a href="#" className="logo" aria-label="SystemLab home">
          <Layers3 size={26} strokeWidth={2.2} />
          SystemLab
        </a>
        <nav aria-label="Main navigation">
          {links.map((label) => (
            <a
              key={label}
              href={"#" + label}
              aria-current={
                (page === "Database" ? "Playground" : page) === label
                  ? "page"
                  : undefined
              }
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="bar-tools">
          <button
            type="button"
            className="bar-search"
            onClick={() => setSearchOpen(true)}
            aria-label={`Search SystemLab (${isMac ? "Command K" : "Control K"})`}
            aria-keyshortcuts="Meta+K Control+K /"
          >
            <Search size={16} aria-hidden="true" />
            <span className="bar-search-label">Search</span>
            <kbd className="bar-search-kbd">{isMac ? "⌘K" : "Ctrl K"}</kbd>
          </button>
          <button
            type="button"
            className="icon"
            onClick={() => setTheme(opposite)}
            aria-label={"Switch to " + opposite + " theme"}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      <main tabIndex={-1} key={page} className="route">
        {page === "Catalogue" ? (
          <Catalogue />
        ) : page === "Playbooks" ? (
          <Playbooks
            initialPlaybookId={initialPlaybookId}
            onLoadCase={handleLoadCase}
          />
        ) : page === "History" ? (
          <div className="narrow">
            <h1>Experiment history</h1>
            <p>Open a saved run or compare two configurations.</p>
            {history.isPending ? (
              <p>Loading runs…</p>
            ) : history.error ? (
              <p role="alert">
                {history.error.message}{" "}
                <button onClick={() => history.refetch()}>Retry</button>
              </p>
            ) : (
              <Comparison
                runs={history.data}
                removed={(id) => {
                  if (selected?.id === id) setSelected(undefined);
                }}
                open={(run) => {
                  setActiveCase(undefined);
                  setSelected(run);
                  window.location.hash = "Playground";
                }}
              />
            )}
          </div>
        ) : page === "Playground" || page === "Database" ? (
          <Lab
            run={selected}
            update={setSelected}
            runs={history.data ?? []}
            dark={dark}
            initialTab={page === "Database" ? "Local database" : "Architecture"}
            activeCase={activeCase}
            onSelectCase={setActiveCase}
          />
        ) : (
          <Home
            dark={dark}
            onLoadCase={handleLoadCase}
            onOpenPlaybook={handleOpenPlaybook}
            onOpenSearch={() => setSearchOpen(true)}
          />
        )}
      </main>
      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        dark={dark}
        onNavigate={handleNavigate}
        onLoadCase={handleLoadCase}
        onOpenPlaybook={handleOpenPlaybook}
        onToggleTheme={() => setTheme(opposite)}
        onResetLab25={handleResetLab25}
      />
    </div>
  );
}
