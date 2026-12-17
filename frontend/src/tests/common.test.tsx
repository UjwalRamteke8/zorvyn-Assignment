import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  CategoryChip,
  EmptyState,
  ErrorState,
  MoneyText,
  PageHeader,
  RoleBadge,
  StatCard,
  ThemeProvider,
  ThemeToggle,
  TypeBadge,
} from "../components/common";

describe("Phase 1 common components", () => {
  it("formats currency with tabular numerals and semantic sign colors", () => {
    const { rerender } = render(<MoneyText amount={1250.5} showSign />);
    const positive = screen.getByText("+$1,250.50");
    expect(positive).toHaveClass("tabular-nums");
    expect(positive.className).toContain("emerald");

    rerender(<MoneyText amount={-420.25} />);
    const negative = screen.getByText("-$420.25");
    expect(negative.className).toContain("rose");
  });

  it("renders role and type badges accurately", () => {
    render(
      <div>
        <RoleBadge role="admin" />
        <RoleBadge role="analyst" />
        <RoleBadge role="viewer" />
        <TypeBadge type="income" />
        <TypeBadge type="expense" />
        <TypeBadge type="transfer" />
      </div>,
    );

    expect(screen.getByText("Admin").className).toContain("purple");
    expect(screen.getByText("Analyst").className).toContain("blue");
    expect(screen.getByText("Viewer").className).toContain("slate");
    expect(screen.getByText("Income").className).toContain("emerald");
    expect(screen.getByText("Expense").className).toContain("rose");
    expect(screen.getByText("Transfer").className).toContain("indigo");
  });

  it("renders ErrorState and triggers retry callback", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <ErrorState
        message="Unable to fetch ledger."
        statusCode={500}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText(/500/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders PageHeader, StatCard, EmptyState, and CategoryChip", () => {
    render(
      <div>
        <PageHeader title="Ledger" description="Financial records" />
        <StatCard label="Net Balance" value="$1,000.00" delta="+5%" deltaPositive />
        <EmptyState title="No items" description="Nothing here yet." />
        <CategoryChip category="Payroll" selected />
      </div>,
    );

    expect(screen.getByRole("heading", { name: "Ledger" })).toBeInTheDocument();
    expect(screen.getByText("$1,000.00")).toBeInTheDocument();
    expect(screen.getByText("No items")).toBeInTheDocument();
    expect(screen.getByText("Payroll")).toBeInTheDocument();
  });

  it("toggles theme between light and dark", async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    render(
      <ThemeProvider defaultTheme="light">
        <ThemeToggle />
      </ThemeProvider>,
    );

    await user.click(screen.getByRole("button", { name: /change theme/i }));
    await user.click(screen.getByRole("menuitem", { name: "Dark" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
