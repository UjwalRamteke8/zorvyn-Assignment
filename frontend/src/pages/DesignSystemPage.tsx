import { useEffect, useState, useSearchParams, useNavigate } from "react";
import { zodResolver } from "@hookform/resolvers/zod";

// per-request mTLS mock mode hook: URL search param > localStorage > "ok"
useMTLSMode = (): "ok" | "cert-missing" | "cert-revoked" => {
  const searchParams = useSearchParams();
  const urlMode = searchParams.get("mtlsMode") as
    | "ok"
    | "cert-missing"
    | "cert-revoked"
    | null;
  const storedMode = localStorage.getItem("mtlsMode") as
    | "ok"
    | "cert-missing"
    | "cert-revoked"
    | null;
  return urlMode || storedMode || "ok";
};
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CalendarIcon,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Download,
  FileText,
  Layers,
  MoreHorizontal,
  Plus,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  CategoryChip,
  EmptyState,
  ErrorState,
  MoneyText,
  PageHeader,
  RoleBadge,
  StatCard,
  ThemeSegmentedControl,
  ThemeToggle,
  TypeBadge,
  useTheme,
} from "@/components/common";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { RecordType, UserRole } from "@/types";

const sampleSchema = z.object({
  description: z.string().min(3, "Description must be at least 3 characters."),
  amount: z.coerce
    .number({ invalid_type_error: "Enter a valid number." })
    .positive("Amount must be greater than zero."),
  type: z.enum(["income", "expense", "transfer"]),
  confirmAudit: z.boolean().refine((val) => val, {
    message: "Please confirm ledger compliance before submitting.",
  }),
});

type SampleFormValues = z.infer<typeof sampleSchema>;

interface SampleLedgerRow {
  id: string;
  date: string;
  description: string;
  category: string;
  type: RecordType;
  amount: number;
}

const SAMPLE_ROWS: SampleLedgerRow[] = [
  {
    id: "REC-1042",
    date: "2026-12-10",
    description: "Enterprise SaaS Settlement",
    category: "Revenue",
    type: "income",
    amount: 24850.0,
  },
  {
    id: "REC-1041",
    date: "2026-12-09",
    description: "Cloud Infrastructure — AWS US-East",
    category: "Infrastructure",
    type: "expense",
    amount: -3412.45,
  },
  {
    id: "REC-1040",
    date: "2026-12-08",
    description: "Treasury Sweep to Reserve Vault",
    category: "Treasury",
    type: "transfer",
    amount: 10000.0,
  },
];

const ROLE_CAPABILITIES: Record<UserRole, string> = {
  admin:
    "Full access: read dashboards, create/edit/delete records, and manage user roles.",
  analyst:
    "Write access: read dashboards and create or update financial records.",
  viewer:
    "Read-only access: inspect records, analytics, and audit summaries.",
};

const INITIAL_CATEGORIES = ["Payroll", "Infrastructure", "Revenue", "Compliance"];

export function DesignSystemPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date("2026-12-15T00:00:00"),
  );
  const [selectedRole, setSelectedRole] = useState<UserRole>("admin");
  const [selectedCategory, setSelectedCategory] = useState<string>("Revenue");
  const [categories, setCategories] = useState<string[]>(INITIAL_CATEGORIES);
  const [commandOpen, setCommandOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [agreed, setAgreed] = useState(true);

  // mTLS mock mode for demo/Development: "ok" | "cert-missing" | "cert-revoked"
  const [mTLSMode, setMTLSMode] = useState<
    | "ok"
    | "cert-missing"
    | "cert-revoked"
  >("ok");

  // Initialize from Vite env var (available in browser via import.meta.env)
  useEffect(() => {
    const envMode = import.meta.env.VITE_MTLS_MOCK_MODE as
      | "ok"
      | "cert-missing"
      | "cert-revoked"
      | undefined;
    if (envMode && envMode !== "ok") {
      setMTLSMode(envMode);
      localStorage.setItem("mtlsMockMode", envMode);
    } else {
      const stored = localStorage.getItem("mtlsMockMode") as
        | "ok"
        | "cert-missing"
        | "cert-revoked"
      | null;
      if (stored) setMTLSMode(stored);
    }
  }, []);

  // Sync URL query param to localStorage (for persistence across sessions)
  useEffect(() => {
    const searchMode = new URLSearchParams(
      new URL(window.location.href).searchParams,
    ).get("mtlsMode") as "ok" | "cert-missing" | "cert-revoked" | null;
    if (searchMode) {
      localStorage.setItem("mtlsMockMode", searchMode);
      setMTLSMode(searchMode);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const form = useForm<SampleFormValues>({
    resolver: zodResolver(sampleSchema),
    defaultValues: {
      description: "Q4 Advisory Retainer",
      amount: 4250,
      type: "income",
      confirmAudit: true,
    },
  });

  function onSubmit(values: SampleFormValues) {
    toast.success("Sample record validated", {
      description: `${values.description} (${values.type}) — $${values.amount.toFixed(2)}`,
    });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(ellipse_at_top,_rgba(67,56,202,0.08),_transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.14),_transparent_65%)]" />

      <header className="sticky top-0 z-40 border-b border-border/80 bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm ring-1 ring-inset ring-white/15">
              <Wallet className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight">
                  Zorvyn Finance
                </span>
                <Badge variant="secondary" className="px-2 py-0 text-[11px]">
                  Design System
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                UI foundation &amp; component kit
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => setCommandOpen(true)}
            >
              <Search className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Command</span>
              <kbd className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                ⌘K
              </kbd>
            </Button>
          <ThemeSegmentedControl />
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`?mtlsMode=ok`, { replace: true })}
              className={cn(
                "flex-1",
                mTLSMode === "ok" && "bg-primary/10 text-primary",
                "hover:bg-primary/20"
              )}
              title="Cert OK"
            >
              OK
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`?mtlsMode=cert-missing`, { replace: true })}
              className={cn(
                "flex-1",
                mTLSMode === "cert-missing" && "bg-error/10 text-error",
                "hover:bg-error/20"
              )}
              title="Cert Missing"
            >
              Missing
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`?mtlsMode=cert-revoked`, { replace: true })}
              className={cn(
                "flex-1",
                mTLSMode === "cert-revoked" && "bg-error/10 text-error",
                "hover:bg-error/20"
              )}
              title="Cert Revoked"
            >
              Revoked
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <PageHeader
            eyebrow="Phase 1 · Design Foundation"
            title="Design System & Component Kit"
            description="Verified color tokens, tabular typography, domain-specific financial primitives, and accessible shadcn/ui controls across light and dark surfaces."
            badge={<RoleBadge role="admin" />}
            actions={
              <>
                <Button
                  variant="outline"
                  onClick={() => setCommandOpen(true)}
                >
                  <Search className="h-4 w-4" />
                  Quick Search
                </Button>
                <Button
                  onClick={() =>
                    toast.success("Design system ready", {
                      description: `Active surface theme: ${resolvedTheme} mode.`,
                    })
                  }
                >
                  <Sparkles className="h-4 w-4" />
                  Trigger Toast
                </Button>
              </>
            }
          />
        </motion.div>

        {/* 1. Color Tokens */}
        <section aria-labelledby="tokens-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="tokens-heading"
              className="text-base font-semibold tracking-tight sm:text-lg"
            >
              1. Semantic Color Tokens
            </h2>
            <span className="text-xs text-muted-foreground">
              WCAG AA contrast calibrated
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border/80">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Primary · Indigo</CardTitle>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    --primary
                  </code>
                </div>
                <CardDescription>Actions, focus rings, active nav</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center gap-3">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-primary shadow-sm ring-2 ring-primary/20" />
                <div className="text-xs">
                  <p className="font-medium text-foreground">Brand Accent</p>
                  <p className="text-muted-foreground">AA verified foreground</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/80">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Income · Emerald</CardTitle>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    --income
                  </code>
                </div>
                <CardDescription>Positive cashflow &amp; inflows</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center gap-3">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-income shadow-sm ring-2 ring-emerald-500/20" />
                <div className="text-xs">
                  <MoneyText amount={128450.75} showSign className="text-sm" />
                  <p className="text-muted-foreground">tabular-nums enabled</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/80">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Expense · Rose</CardTitle>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    --expense
                  </code>
                </div>
                <CardDescription>Outflows &amp; destructive states</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center gap-3">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-expense shadow-sm ring-2 ring-rose-500/20" />
                <div className="text-xs">
                  <MoneyText amount={-42310.19} className="text-sm" />
                  <p className="text-muted-foreground">tabular-nums enabled</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/80">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Warning · Amber</CardTitle>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    --warning
                  </code>
                </div>
                <CardDescription>Alerts &amp; threshold notices</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center gap-3">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-warning shadow-sm ring-2 ring-amber-500/20" />
                <div>
                  <Badge variant="warning">Pending Review</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* 2. Common Fintech Components */}
        <section aria-labelledby="common-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="common-heading"
              className="text-base font-semibold tracking-tight sm:text-lg"
            >
              2. Common Fintech Components
            </h2>
            <span className="text-xs text-muted-foreground">
              KPI cards, RBAC badges, money formatting &amp; states
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Income"
              value={<MoneyText amount={142850.4} tone="neutral" />}
              delta="+12.4%"
              deltaPositive
              subtitle="vs prior 30d"
              icon={ArrowDownLeft}
              tone="income"
            />
            <StatCard
              label="Total Expenses"
              value={<MoneyText amount={58420.15} tone="neutral" />}
              delta="+3.1%"
              deltaPositive={false}
              subtitle="vs prior 30d"
              icon={ArrowUpRight}
              tone="expense"
            />
            <StatCard
              label="Net Balance"
              value={<MoneyText amount={84430.25} showSign />}
              delta="Healthy"
              deltaPositive
              subtitle="48 records"
              icon={DollarSign}
              tone="default"
            />
            <StatCard
              label="Loading Skeleton"
              value="$0.00"
              icon={Activity}
              loading
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="flex flex-col border-border/80">
              <CardHeader>
                <CardTitle className="text-base">
                  Roles, Record Types &amp; Category Chips
                </CardTitle>
                <CardDescription>
                  Click any role or category chip to inspect live state styling
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Access Roles (RBAC)
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {(["admin", "analyst", "viewer"] as UserRole[]).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setSelectedRole(role)}
                        className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        <RoleBadge
                          role={role}
                          className={
                            selectedRole === role
                              ? "ring-2 ring-primary/40 ring-offset-2 ring-offset-card"
                              : "opacity-80 hover:opacity-100"
                          }
                        />
                      </button>
                    ))}
                  </div>
                  <p className="rounded-lg border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    <span className="font-semibold capitalize text-foreground">
                      {selectedRole}:
                    </span>{" "}
                    {ROLE_CAPABILITIES[selectedRole]}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Transaction Types &amp; Category Chips
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <TypeBadge type="income" />
                    <TypeBadge type="expense" />
                    <TypeBadge type="transfer" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {categories.map((cat) => (
                      <CategoryChip
                        key={cat}
                        category={cat}
                        selected={selectedCategory === cat}
                        onClick={() => setSelectedCategory(cat)}
                      />
                    ))}
                    <CategoryChip
                      category="Removable"
                      onRemove={() =>
                        toast.info("Category chip remove clicked")
                      }
                    />
                    {categories.length < INITIAL_CATEGORIES.length ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setCategories(INITIAL_CATEGORIES)}
                      >
                        Reset
                      </Button>
                    ) : null}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="flex flex-col border-border/80">
              <CardHeader>
                <CardTitle className="text-base">
                  Typography &amp; Tabular Money Alignment
                </CardTitle>
                <CardDescription>
                  Inter with fixed-width numerals for vertical balance alignment
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 space-y-4">
                <div className="divide-y rounded-xl border bg-muted/30">
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-muted-foreground">Gross Inflows</span>
                    <MoneyText amount={142850.4} showSign />
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-muted-foreground">Operating Outflows</span>
                    <MoneyText amount={-58420.15} />
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-muted-foreground">Pending Hold</span>
                    <MoneyText amount={0} />
                  </div>
                  <div className="flex items-center justify-between bg-card/80 px-4 py-3 text-sm font-semibold">
                    <span>Net Settlement</span>
                    <MoneyText amount={84430.25} showSign className="text-base" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>Font: Inter · numeric: tabular-nums</span>
                  <span>Currency: Intl.NumberFormat (USD)</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <EmptyState
              icon={FileText}
              title="No records match this filter"
              description="Adjust your date window or clear active category filters to inspect ledger entries."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toast.info("Filters cleared")}
                >
                  Clear Filters
                </Button>
              }
            />
            <ErrorState
              title="Failed to sync financial summary"
              statusCode={500}
              message="The Zorvyn API returned an unexpected upstream error while aggregating monthly balances."
              onRetry={() => toast.info("Retrying API request...")}
            />
          </div>
        </section>

        {/* 3. shadcn/ui Component Matrix */}
        <section aria-labelledby="shadcn-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="shadcn-heading"
              className="text-base font-semibold tracking-tight sm:text-lg"
            >
              3. shadcn/ui Component Matrix
            </h2>
            <span className="text-xs text-muted-foreground">
              20 accessible primitives
            </span>
          </div>

          <Tabs defaultValue="controls" className="w-full">
            <TabsList className="inline-flex h-auto max-w-full flex-wrap justify-start gap-1 border border-border/70">
              <TabsTrigger value="controls">Buttons &amp; Inputs</TabsTrigger>
              <TabsTrigger value="form">Validated Form</TabsTrigger>
              <TabsTrigger value="table">Ledger Table</TabsTrigger>
              <TabsTrigger value="overlays">Dialogs &amp; Overlays</TabsTrigger>
            </TabsList>

            <TabsContent value="controls">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card className="border-border/80">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Buttons, Badges &amp; Theme Dropdown
                    </CardTitle>
                    <CardDescription>
                      Primary indigo, secondary, outline, ghost, destructive &amp; link
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <Button>
                        <Plus className="h-4 w-4" />
                        Primary
                      </Button>
                      <Button variant="secondary">Secondary</Button>
                      <Button variant="outline">Outline</Button>
                      <Button variant="ghost">Ghost</Button>
                      <Button variant="destructive">Destructive</Button>
                      <Button variant="link">Link</Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm">Small</Button>
                      <Button size="default">Default</Button>
                      <Button size="lg">Large</Button>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="icon"
                            variant="outline"
                            aria-label="Export ledger"
                            onClick={() => toast.info("Export queued")}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Export CSV</TooltipContent>
                      </Tooltip>
                      <ThemeToggle />
                    </div>
                    <div className="flex flex-wrap gap-2 border-t pt-3">
                      <Badge>Default</Badge>
                      <Badge variant="secondary">Secondary</Badge>
                      <Badge variant="outline">Outline</Badge>
                      <Badge variant="destructive">Error</Badge>
                      <Badge variant="income">Income</Badge>
                      <Badge variant="expense">Expense</Badge>
                      <Badge variant="warning">Warning</Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/80">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Inputs, Select, Calendar Popover &amp; Checkbox
                    </CardTitle>
                    <CardDescription>
                      Accessible controls with clear focus rings &amp; loading skeletons
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="ds-search">Search description</Label>
                        <Input
                          id="ds-search"
                          placeholder="e.g. AWS Settlement"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Record Type</Label>
                        <Select defaultValue="income">
                          <SelectTrigger aria-label="Record type">
                            <SelectValue placeholder="Choose type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="income">Income</SelectItem>
                            <SelectItem value="expense">Expense</SelectItem>
                            <SelectItem value="transfer">Transfer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="justify-start">
                            <CalendarIcon className="h-4 w-4" />
                            {selectedDate
                              ? format(selectedDate, "PPP")
                              : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={setSelectedDate}
                          />
                        </PopoverContent>
                      </Popover>

                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="ds-check"
                          checked={agreed}
                          onCheckedChange={(checked) =>
                            setAgreed(checked === true)
                          }
                        />
                        <Label htmlFor="ds-check" className="text-sm">
                          Include archived records
                        </Label>
                      </div>
                    </div>

                    <div className="space-y-2 border-t pt-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        Skeleton placeholders
                      </p>
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-9 w-9 rounded-full" />
                        <div className="flex-1 space-y-1.5">
                          <Skeleton className="h-3.5 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="form">
              <Card className="border-border/80">
                <CardHeader>
                  <CardTitle className="text-base">
                    React Hook Form + Zod Example
                  </CardTitle>
                  <CardDescription>
                    Validates input inline and triggers a Sonner notification
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form
                      onSubmit={form.handleSubmit(onSubmit)}
                      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                    >
                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Monthly retainer"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Shown on audit statements.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Amount (USD)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                className="tabular-nums"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Type</FormLabel>
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="income">Income</SelectItem>
                                <SelectItem value="expense">Expense</SelectItem>
                                <SelectItem value="transfer">
                                  Transfer
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="confirmAudit"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-2.5 space-y-0 rounded-lg border p-3.5">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={(val) =>
                                  field.onChange(val === true)
                                }
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Confirm ledger entry</FormLabel>
                              <FormDescription>
                                Attest entry matches supporting invoice.
                              </FormDescription>
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />
                      <div className="sm:col-span-2">
                        <Button type="submit">
                          <CheckCircle2 className="h-4 w-4" />
                          Validate &amp; Submit
                        </Button>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="table">
              <Card className="border-border/80">
                <CardHeader>
                  <CardTitle className="text-base">
                    Financial Records Table Preview
                  </CardTitle>
                  <CardDescription>
                    Tabular numerals, semantic badges, and row dropdown actions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="w-12 text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {SAMPLE_ROWS.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {row.id}
                          </TableCell>
                          <TableCell className="tabular-nums text-muted-foreground">
                            {row.date}
                          </TableCell>
                          <TableCell className="font-medium">
                            {row.description}
                          </TableCell>
                          <TableCell>
                            <CategoryChip category={row.category} />
                          </TableCell>
                          <TableCell>
                            <TypeBadge type={row.type} />
                          </TableCell>
                          <TableCell className="text-right">
                            <MoneyText amount={row.amount} showSign />
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Actions for ${row.id}`}
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Record</DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() =>
                                    toast.info(`Inspecting ${row.id}`)
                                  }
                                >
                                  <CreditCard className="h-4 w-4" />
                                  View details
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() =>
                                    toast.error(`Delete ${row.id} simulated`)
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="overlays">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card className="flex flex-col border-border/80">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Dialog, Sheet, AlertDialog &amp; Sonner
                    </CardTitle>
                    <CardDescription>
                      Modal workflows, slide-over filter drawers, and toast notifications
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-5">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Modals &amp; Drawers</span>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                          <DialogTrigger asChild>
                            <Button variant="outline">Open Dialog</Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit Record Metadata</DialogTitle>
                              <DialogDescription>
                                Update categorization before closing the fiscal period.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-2 py-2">
                              <Label htmlFor="dialog-cat">Category</Label>
                              <Input
                                id="dialog-cat"
                                defaultValue="Infrastructure"
                              />
                            </div>
                            <DialogFooter>
                              <Button
                                variant="outline"
                                onClick={() => setDialogOpen(false)}
                              >
                                Cancel
                              </Button>
                              <Button
                                onClick={() => {
                                  setDialogOpen(false);
                                  toast.success("Metadata updated");
                                }}
                              >
                                Save changes
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>

                        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                          <SheetTrigger asChild>
                            <Button variant="outline">
                              <SlidersHorizontal className="h-4 w-4" />
                              Open Filter Sheet
                            </Button>
                          </SheetTrigger>
                          <SheetContent>
                            <SheetHeader>
                              <SheetTitle>Ledger Filters</SheetTitle>
                              <SheetDescription>
                                Narrow records by role scope, category, or date range.
                              </SheetDescription>
                            </SheetHeader>
                            <div className="space-y-4 py-4">
                              <div className="space-y-1.5">
                                <Label htmlFor="sheet-cat">Category</Label>
                                <Input
                                  id="sheet-cat"
                                  placeholder="All categories"
                                />
                              </div>
                            </div>
                            <SheetFooter>
                              <Button
                                variant="outline"
                                onClick={() => setSheetOpen(false)}
                              >
                                Close
                              </Button>
                              <Button
                                onClick={() => {
                                  setSheetOpen(false);
                                  toast.info("Filters applied");
                                }}
                              >
                                Apply
                              </Button>
                            </SheetFooter>
                          </SheetContent>
                        </Sheet>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive">
                              <Trash2 className="h-4 w-4" />
                              Delete Alert
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete financial record?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This action permanently removes REC-1041 from the ledger and requires Admin privileges.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() =>
                                  toast.error("Record deleted (demo)")
                                }
                              >
                                Confirm Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>

                    <div className="space-y-2.5 border-t pt-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sonner Toast Notifications</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            toast.success("Record saved", {
                              description: "REC-1042 synced to ledger.",
                            })
                          }
                        >
                          Success Toast
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            toast.info("Export ready", {
                              description: "48 records prepared for CSV.",
                            })
                          }
                        >
                          Info Toast
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            toast.warning("Session expiring soon", {
                              description: "Re-authenticate in 5 minutes.",
                            })
                          }
                        >
                          Warning Toast
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            toast.error("403 Forbidden: Admin required")
                          }
                        >
                          Error Toast
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="justify-between border-t pt-4 text-xs text-muted-foreground">
                    <span>Focus-trapped Radix dialogs</span>
                    <span>Esc to dismiss</span>
                  </CardFooter>
                </Card>

                <Card className="flex flex-col border-border/80">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">
                        Command Palette Preview
                      </CardTitle>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCommandOpen(true)}
                      >
                        Open Modal (⌘K)
                      </Button>
                    </div>
                    <CardDescription>
                      Inline searchable command list &amp; global quick switcher
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <Command className="rounded-xl border">
                      <CommandInput placeholder="Search Zorvyn commands..." />
                      <CommandList>
                        <CommandEmpty>No matching commands.</CommandEmpty>
                        <CommandGroup heading="Navigation">
                          <CommandItem
                            onSelect={() => toast.info("Dashboard selected")}
                          >
                            <Activity className="h-4 w-4" />
                            <span>Financial Overview</span>
                            <CommandShortcut>G D</CommandShortcut>
                          </CommandItem>
                          <CommandItem
                            onSelect={() => toast.info("Records selected")}
                          >
                            <FileText className="h-4 w-4" />
                            <span>Records Ledger</span>
                            <CommandShortcut>G R</CommandShortcut>
                          </CommandItem>
                          <CommandItem
                            onSelect={() => toast.info("Users selected")}
                          >
                            <Shield className="h-4 w-4" />
                            <span>User Access Control</span>
                            <CommandShortcut>G U</CommandShortcut>
                          </CommandItem>
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </section>
      </main>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Theme">
            <CommandItem
              onSelect={() => {
                setTheme("light");
                setCommandOpen(false);
              }}
            >
              <span>Switch to Light theme</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setTheme("dark");
                setCommandOpen(false);
              }}
            >
              <span>Switch to Dark theme</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setTheme("system");
                setCommandOpen(false);
              }}
            >
              <span>Follow System theme</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
}
