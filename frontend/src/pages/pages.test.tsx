import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "@/App";
import { EMPTY_BUNDLE, ResultsProvider } from "@/lib/data";
import type { Bundle } from "@/lib/types";
import { realBundle } from "@/test/repo";

const ROUTES: [string, RegExp][] = [
  ["/", /AgentGuard/i],
  ["/arena", /Watch an agent shop/i],
  ["/lab", /evidence base/i],
  ["/lab/leaky-vs-honest", /Leaky vs honest evaluation/i],
  ["/lab/leaderboard", /Cross-dataset model leaderboard/i],
  ["/lab/decision", /Decision lab/i],
  ["/lab/queue", /Queue simulator/i],
  ["/results", /Every number/i],
  ["/nope", /does not exist/i],
];

function renderAt(path: string, bundle: Bundle) {
  return render(
    <ResultsProvider bundle={bundle}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </ResultsProvider>,
  );
}

describe("every page renders", () => {
  it.each(ROUTES)("%s with the real results", (path, heading) => {
    renderAt(path, realBundle());
    expect(screen.getAllByRole("heading", { name: heading }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/No results for this page yet/)).toBeNull();
  });

  it.each(ROUTES.filter(([p]) => p !== "/nope"))("%s with no results at all", (path, heading) => {
    renderAt(path, EMPTY_BUNDLE);
    expect(screen.getAllByRole("heading", { name: heading }).length).toBeGreaterThan(0);
  });

  it("explains how to generate missing results instead of showing a number", () => {
    renderAt("/arena", EMPTY_BUNDLE);
    expect(screen.getByText(/No results for this page yet/)).toBeInTheDocument();
  });
});

describe("arena", () => {
  it("shows the signed intent and a decision for the default scenario", () => {
    renderAt("/arena", realBundle());
    expect(screen.getByText(/Signed user intent/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Approve|Step up|Decline/).length).toBeGreaterThan(0);
  });
});
