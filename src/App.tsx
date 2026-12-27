import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Coffee,
  CreditCard,
  Download,
  Ellipsis,
  FileChartColumn,
  GraduationCap,
  Heart,
  Home,
  Landmark,
  Lightbulb,
  ListFilter,
  LockKeyhole,
  Menu,
  MoreHorizontal,
  PiggyBank,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  DEFAULT_DATA,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  makeId,
  monthKey,
  readSavedData,
  STORAGE_KEY,
  sumBy,
  todayISO,
} from "./types";
import type { Budget, Category, FinBuddyData, Goal, ReminderSettings, Transaction, TransactionKind } from "./types";

type View = "overview" | "transactions" | "budgets" | "goals" | "insights" | "learn" | "reminders" | "profile";
type Modal = "transaction" | "budget" | "goal" | "fund" | "lesson" | null;
type Range = "all" | "day" | "week" | "month";

const translations: Record<string, Record<string, string>> = {
  English: {},
  Hindi: {
    Overview: "डैशबोर्ड",
    Transactions: "लेन-देन",
    Budgets: "बजट",
    "Savings goals": "बचत लक्ष्य",
    Insights: "रिपोर्ट",
    Academy: "सीखें",
    Reminders: "रिमाइंडर",
    "My profile": "प्रोफ़ाइल",
    "Good morning": "सुप्रभात",
    "Good afternoon": "नमस्ते",
    "Good evening": "शुभ संध्या",
    "Add transaction": "लेन-देन जोड़ें",
    "Recorded balance": "दर्ज शेष",
    "Monthly income": "मासिक आय",
    "Monthly spending": "मासिक खर्च",
    "Savings progress": "बचत की प्रगति",
    "Recent transactions": "हाल के लेन-देन",
    "View all": "सभी देखें",
    "Add budget": "बजट जोड़ें",
    "Create a goal": "लक्ष्य बनाएँ",
    "Save changes": "बदलाव सहेजें",
    Expense: "खर्च",
    Income: "आय",
    Amount: "राशि",
    Category: "श्रेणी",
    Date: "तारीख",
    "Short note": "छोटा नोट",
    "Payment method": "भुगतान का तरीका",
    Cancel: "रद्द करें",
    "Save transaction": "लेन-देन सहेजें",
    "Save monthly budget": "मासिक बजट सहेजें",
    "Create goal": "लक्ष्य बनाएँ",
    "Start lesson": "पाठ शुरू करें",
    "Daily transaction reminder": "दैनिक लेन-देन रिमाइंडर",
    "Savings goal reminder": "बचत लक्ष्य रिमाइंडर",
    "Budget limit warning": "बजट सीमा चेतावनी",
    "Monthly summary": "मासिक सारांश",
    "About you": "आपके बारे में",
    "Your month,": "आपका महीना,",
    "at a glance.": "एक नज़र में।",
  },
};

const navItems: { id: View; label: string; icon: LucideIcon; group: string }[] = [
  { id: "overview", label: "Overview", icon: Home, group: "workspace" },
  { id: "transactions", label: "Transactions", icon: CreditCard, group: "workspace" },
  { id: "budgets", label: "Budgets", icon: Wallet, group: "workspace" },
  { id: "goals", label: "Savings goals", icon: Target, group: "workspace" },
  { id: "insights", label: "Insights", icon: FileChartColumn, group: "workspace" },
  { id: "learn", label: "Academy", icon: GraduationCap, group: "grow" },
  { id: "reminders", label: "Reminders", icon: Bell, group: "grow" },
  { id: "profile", label: "My profile", icon: Settings, group: "account" },
];

const categoryMeta: Record<string, { icon: LucideIcon; color: string; tint: string }> = {
  Food: { icon: Coffee, color: "#bc7547", tint: "#f8eee5" },
  Transport: { icon: ArrowUpRight, color: "#5575a2", tint: "#eaf0f8" },
  Shopping: { icon: ShoppingBag, color: "#a56890", tint: "#f6eaf2" },
  Education: { icon: BookOpen, color: "#6d76b0", tint: "#eeeff9" },
  Bills: { icon: Landmark, color: "#78835f", tint: "#f0f3e8" },
  Entertainment: { icon: Sparkles, color: "#c27b4f", tint: "#fbefe4" },
  Salary: { icon: ArrowDownLeft, color: "#448568", tint: "#e7f3ed" },
  Freelance: { icon: Lightbulb, color: "#b28a38", tint: "#f8f2de" },
  Other: { icon: Ellipsis, color: "#727b75", tint: "#edf0ed" },
};

const lessons = [
  {
    id: "needs-wants",
    title: "Needs, wants, and trade-offs",
    category: "Needs and wants",
    minutes: "4 min",
    icon: Heart,
    color: "#eaf3e8",
    text: "Needs cover essentials such as food, housing, transport, and healthcare. Wants are optional purchases. When money is limited, compare a purchase with your current priorities before deciding.",
    tip: "Before a non-essential purchase, wait a day. If it still fits your budget, decide then.",
    question: "Which question can help you identify a want?",
    answers: ["Could I postpone this without affecting an essential?", "Will this help me stay safe today?", "Is this the cheapest option?"],
    correct: 0,
  },
  {
    id: "first-budget",
    title: "Build a simple budget",
    category: "Budgeting basics",
    minutes: "5 min",
    icon: Wallet,
    color: "#f5eddf",
    text: "A budget estimates the money you expect to receive and spend. List regular costs first, reserve an amount for savings if you can, and leave room for irregular expenses.",
    tip: "Review your budget once a week and adjust categories when your plans change.",
    question: "What is a budget meant to do?",
    answers: ["Make every month exactly the same", "Help you choose where money goes", "Stop you from spending on fun"],
    correct: 1,
  },
  {
    id: "small-savings",
    title: "Start a savings goal",
    category: "Saving goals",
    minutes: "3 min",
    icon: PiggyBank,
    color: "#e8eef5",
    text: "A goal is easier to plan when it has a target amount and a date. Divide the remaining amount by the time left to estimate a regular contribution.",
    tip: "Choose an amount you can repeat. Update the date or contribution if your budget changes.",
    question: "What makes a savings goal easier to follow?",
    answers: ["A clear target and a manageable next step", "Waiting until you have a large amount", "Tracking only at the end of the year"],
    correct: 0,
  },
  {
    id: "spend-safely",
    title: "Check before you pay",
    category: "Safer spending",
    minutes: "4 min",
    icon: ShieldCheck,
    color: "#f5e9e3",
    text: "Check the recipient and total before you approve a digital payment. Never share a one-time password with anyone.",
    tip: "If a payment request is unexpected, verify it using contact details you already trust.",
    question: "What should you do with a one-time password?",
    answers: ["Share it only with a trusted seller", "Never share it with another person", "Send it if the message looks official"],
    correct: 1,
  },
];

function localDate(date = new Date()): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function formatCurrency(value: number, currency: string, compact = false): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
      notation: compact ? "compact" : "standard",
    }).format(value);
  } catch {
    return `${currency} ${Math.round(value).toLocaleString("en-IN")}`;
  }
}

function currencySymbol(currency: string): string {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency;
  } catch {
    return currency;
  }
}

function formatDate(value: string): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(`${value}T00:00:00`),
  );
}

function isWithinRange(date: string, range: Range): boolean {
  const today = new Date(`${todayISO()}T00:00:00`);
  const target = new Date(`${date}T00:00:00`);
  if (range === "all") return true;
  if (range === "day") return date === todayISO();
  if (range === "month") return monthKey(date) === monthKey(todayISO());
  const start = new Date(today);
  start.setDate(today.getDate() - 6);
  return target >= start && target <= today;
}

function percent(value: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.max(0, (value / target) * 100));
}

function isFirstVisit(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === null;
  } catch (error) {
    console.error("FinBuddy could not check for saved profile data.", error);
    return false;
  }
}

function App() {
  const [data, setData] = useState<FinBuddyData>(() => readSavedData());
  const [showFirstRun, setShowFirstRun] = useState(isFirstVisit);
  const skipNextPersist = useRef(false);
  const [view, setView] = useState<View>("overview");
  const [modal, setModal] = useState<Modal>(null);
  const [editing, setEditing] = useState<Transaction | Budget | Goal | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<(typeof lessons)[number] | null>(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<Range>("month");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionKind>("all");
  const [analyticsRange, setAnalyticsRange] = useState<"week" | "month">("week");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const wasMobileMenuOpen = useRef(false);
  const t = (text: string) => translations[data.settings.language]?.[text] ?? text;

  useEffect(() => {
    if (mobileMenuOpen) {
      sidebarRef.current?.querySelector<HTMLButtonElement>(".nav-link")?.focus();
    } else if (wasMobileMenuOpen.current) {
      mobileMenuButtonRef.current?.focus();
    }
    wasMobileMenuOpen.current = mobileMenuOpen;
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const closeMenu = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    const closeOnDesktop = () => {
      if (window.innerWidth > 760) setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", closeMenu);
    window.addEventListener("resize", closeOnDesktop);
    return () => {
      window.removeEventListener("keydown", closeMenu);
      window.removeEventListener("resize", closeOnDesktop);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme;
    document.documentElement.lang = data.settings.language === "Hindi" ? "hi" : "en";
    if (skipNextPersist.current) {
      skipNextPersist.current = false;
      return;
    }
    if (showFirstRun) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("FinBuddy could not save data to this browser's local storage.", error);
      setToast("This browser could not save your changes. Check its local storage settings.");
    }
  }, [data, showFirstRun]);

  useEffect(() => {
    const handleInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleInstall);
  }, []);

  useEffect(() => {
    const { daily, savings, budget, summary, time } = data.reminders;
    if (!(daily || savings || budget || summary) || !("Notification" in window) || Notification.permission !== "granted") return;
    const checkReminder = () => {
      const now = new Date();
      const [hour, minute] = time.split(":").map(Number);
      if (now.getHours() !== hour || now.getMinutes() !== minute) return;
      const today = localDate();
      const month = monthKey(today);
      const alreadySent = (key: string) => localStorage.getItem(key) === today;
      const sendOnce = (key: string, title: string, body: string) => {
        if (alreadySent(key)) return;
        localStorage.setItem(key, today);
        new Notification(title, { body, icon: `${import.meta.env.BASE_URL}icons/icon-192.svg` });
      };
      if (daily && !data.transactions.some((item) => item.date === today)) {
        sendOnce("finbuddy-daily-reminder", "Record today's transactions", "Add today's income or spending to your history.");
      }
      if (savings && data.goals.length) {
        sendOnce("finbuddy-savings-reminder", "Review a savings goal", "Check the amount saved and remaining target in FinBuddy.");
      }
      if (summary && new Date().getDate() === new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()) {
        sendOnce(`finbuddy-summary-${month}`, "Monthly summary available", "Review recorded income and expenses in Insights.");
      }
      if (budget) {
        data.budgets.forEach((item) => {
          const spent = sumBy(data.transactions.filter((transaction) =>
            transaction.type === "expense" && transaction.category === item.category && monthKey(transaction.date) === month,
          ), (transaction) => transaction.amount);
          if (spent >= item.limit * 0.8) {
            sendOnce(`finbuddy-budget-${month}-${item.id}`, `${item.category} budget limit`, `You've used ${Math.round((spent / item.limit) * 100)}% of this month's limit.`);
          }
        });
      }
    };
    const timer = window.setInterval(checkReminder, 30_000);
    checkReminder();
    return () => window.clearInterval(timer);
  }, [data.budgets, data.goals, data.reminders, data.transactions]);

  const currentMonthTransactions = useMemo(
    () => data.transactions.filter((item) => monthKey(item.date) === monthKey(todayISO())),
    [data.transactions],
  );
  const totalIncome = sumBy(data.transactions.filter((item) => item.type === "income"), (item) => item.amount);
  const totalExpenses = sumBy(data.transactions.filter((item) => item.type === "expense"), (item) => item.amount);
  const monthlyIncome = sumBy(
    currentMonthTransactions.filter((item) => item.type === "income"),
    (item) => item.amount,
  );
  const monthlyExpenses = sumBy(
    currentMonthTransactions.filter((item) => item.type === "expense"),
    (item) => item.amount,
  );
  const totalSaved = sumBy(data.goals, (goal) => goal.saved);
  const overallProgress = sumBy(data.goals, (goal) => goal.target)
    ? percent(totalSaved, sumBy(data.goals, (goal) => goal.target))
    : 0;

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  };
  const updateData = (updater: (current: FinBuddyData) => FinBuddyData) => setData((current) => updater(current));
  const openModal = (kind: Exclude<Modal, null>, item?: Transaction | Budget | Goal) => {
    setEditing(item ?? null);
    setModal(kind);
  };

  const filteredTransactions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...data.transactions]
      .filter((item) => isWithinRange(item.date, range))
      .filter((item) => typeFilter === "all" || item.type === typeFilter)
      .filter((item) =>
        !needle || `${item.note} ${item.category} ${item.payment} ${item.amount}`.toLowerCase().includes(needle),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.transactions, query, range, typeFilter]);

  const saveTransaction = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const kind = String(form.get("type")) as TransactionKind;
    const transaction: Transaction = {
      id: (editing as Transaction | null)?.id ?? makeId(),
      type: kind,
      amount: Number(form.get("amount")),
      category: String(form.get("category")) as Category,
      note: String(form.get("note") ?? "").trim(),
      date: String(form.get("date")),
      payment: String(form.get("payment")),
    };
    if (!Number.isFinite(transaction.amount) || transaction.amount <= 0 || !transaction.date) {
      notify("Add a valid amount and date to save this record.");
      return;
    }
    updateData((current) => ({
      ...current,
      transactions: (editing as Transaction | null)
        ? current.transactions.map((item) => (item.id === transaction.id ? transaction : item))
        : [transaction, ...current.transactions],
    }));
    setModal(null);
    notify((editing as Transaction | null) ? "Transaction updated." : "Transaction saved.");
  };

  const deleteTransaction = (transaction: Transaction) => {
    if (!window.confirm("Delete this transaction? This can't be undone.")) return;
    updateData((current) => ({
      ...current,
      transactions: current.transactions.filter((item) => item.id !== transaction.id),
    }));
    notify("Transaction deleted.");
  };

  const saveBudget = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category")) as Category;
    const budget: Budget = {
      id: (editing as Budget | null)?.id ?? makeId(),
      category,
      limit: Number(form.get("limit")),
    };
    if (!Number.isFinite(budget.limit) || budget.limit <= 0) {
      notify("Enter a monthly limit greater than zero.");
      return;
    }
    updateData((current) => ({
      ...current,
      budgets: (editing as Budget | null)
        ? current.budgets.map((item) => (item.id === budget.id ? budget : item))
        : [...current.budgets.filter((item) => item.category !== category), budget],
    }));
    setModal(null);
    notify((editing as Budget | null) ? "Budget updated." : "Monthly budget added.");
  };

  const saveGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const goal: Goal = {
      id: (editing as Goal | null)?.id ?? makeId(),
      title: String(form.get("title")).trim(),
      target: Number(form.get("target")),
      saved: (editing as Goal | null)?.saved ?? 0,
      due: String(form.get("due") ?? ""),
    };
    if (!goal.title || !Number.isFinite(goal.target) || goal.target <= 0) {
      notify("Give your goal a name and a target above zero.");
      return;
    }
    updateData((current) => ({
      ...current,
      goals: (editing as Goal | null)
        ? current.goals.map((item) => (item.id === goal.id ? goal : item))
        : [...current.goals, goal],
    }));
    setModal(null);
    notify((editing as Goal | null) ? "Savings goal updated." : "Your new goal is ready.");
  };

  const fundGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedGoal) return;
    const amount = Number(new FormData(event.currentTarget).get("amount"));
    if (!Number.isFinite(amount) || amount <= 0) {
      notify("Enter an amount above zero.");
      return;
    }
    updateData((current) => ({
      ...current,
      goals: current.goals.map((goal) => (goal.id === selectedGoal.id ? { ...goal, saved: goal.saved + amount } : goal)),
    }));
    setModal(null);
    setSelectedGoal(null);
    notify("Savings progress recorded.");
  };

  const saveSettings = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        name: String(form.get("name") ?? "").trim(),
        userType: String(form.get("userType")),
        currency: String(form.get("currency")),
        language: String(form.get("language")),
        theme: String(form.get("theme")) as "light" | "dark",
      },
    }));
    notify("Your preferences are saved on this device.");
  };

  const finishFirstRun = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        name: String(form.get("name") ?? "").trim(),
        userType: String(form.get("userType") ?? current.settings.userType),
        currency: String(form.get("currency") ?? current.settings.currency),
      },
    }));
    setShowFirstRun(false);
  };
  const skipFirstRun = () => setShowFirstRun(false);

  const updateReminder = (key: keyof ReminderSettings, value: boolean | string) => {
    updateData((current) => ({ ...current, reminders: { ...current.reminders, [key]: value } }));
  };

  const askNotificationPermission = async () => {
    if (!("Notification" in window)) {
      notify("This browser does not support notifications. Your in-app reminders still work.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        notify("Notifications are enabled for FinBuddy.");
      } else {
        notify("Notifications were not enabled. You can change this in your browser settings.");
      }
    } catch (error) {
      console.error("FinBuddy could not request notification permission.", error);
      notify("The browser could not enable notifications. Check its notification settings.");
    }
  };

  const exportCsv = () => {
    if (!data.transactions.length) {
      notify("Add a transaction first to create a report.");
      return;
    }
    const rows = [
      ["Date", "Type", "Category", "Note", "Payment method", "Amount"],
      ...[...data.transactions]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((item) => [
          item.date,
          item.type,
          item.category,
          item.note,
          item.payment,
          item.type === "expense" ? -item.amount : item.amount,
        ]),
    ];
    const csv = rows.map((row) => row.map((field) => {
      const value = typeof field === "string" && /^[\s]*[=+\-@]/.test(field) ? `'${field}` : field;
      return `"${String(value).replaceAll('"', '""')}"`;
    }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `finbuddy-transactions-${todayISO()}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Your transaction report has downloaded.");
  };

  const clearLocalData = () => {
    if (!window.confirm("Delete all FinBuddy data stored on this device? This can't be undone.")) return;
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith("finbuddy-"))
        .forEach((key) => localStorage.removeItem(key));
    } catch (error) {
      console.error("FinBuddy could not remove this browser's saved data.", error);
      notify("This browser could not delete the saved data. Check its local storage settings.");
      return;
    }
    skipNextPersist.current = true;
    setData(DEFAULT_DATA);
    setQuery("");
    notify("Local FinBuddy data has been cleared.");
  };

  const installApp = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } catch (error) {
      console.error("FinBuddy could not start the browser's install prompt.", error);
      notify("The browser could not open the install prompt. Try its app install menu.");
    }
  };

  const changeView = (next: View) => {
    setView(next);
    setMobileMenuOpen(false);
    setQuery("");
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const greeting = (() => {
    const hour = new Date().getHours();
    return t(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  })();
  const displayName = data.settings.name;
  const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long" }).format(new Date());

  return (
    <div className="app-shell">
      <aside ref={sidebarRef} id="app-sidebar" className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <button className="mobile-drawer-close icon-button" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation">
          <X size={20} />
        </button>
        <button className="brand-lockup" onClick={() => changeView("overview")} aria-label="FinBuddy home">
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />
          <span className="brand-wordmark">FinBuddy<span className="brand-wordmark-dot" /></span>
        </button>
        <nav className="side-nav" aria-label="Main navigation">
          <div className="nav-group">
            <p className="nav-group-label">{t("MONEY")}</p>
            {navItems.filter((item) => item.group === "workspace").map((item) => (
              <NavButton key={item.id} item={item} active={view === item.id} onClick={() => changeView(item.id)} t={t} />
            ))}
          </div>
          <div className="nav-group">
            <p className="nav-group-label">{t("GROW")}</p>
            {navItems.filter((item) => item.group === "grow").map((item) => (
              <NavButton key={item.id} item={item} active={view === item.id} onClick={() => changeView(item.id)} t={t} />
            ))}
          </div>
          <div className="nav-group nav-account">
            <p className="nav-group-label">{t("YOU")}</p>
            {navItems.filter((item) => item.group === "account").map((item) => (
              <NavButton key={item.id} item={item} active={view === item.id} onClick={() => changeView(item.id)} t={t} />
            ))}
          </div>
        </nav>
        <div className="side-bottom">
          <button className="profile-chip" onClick={() => changeView("profile")}>
            <span className="avatar">{(data.settings.name || "F").slice(0, 1).toUpperCase()}</span>
            <span className="profile-chip-copy"><strong>{data.settings.name || "Your profile"}</strong><small>{data.settings.userType}</small></span>
            <MoreHorizontal size={18} />
          </button>
        </div>
      </aside>
      {mobileMenuOpen && <button className="mobile-menu-scrim" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}

      <main className="main-panel">
        <header className="topbar">
          <button ref={mobileMenuButtonRef} className="mobile-menu icon-button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={mobileMenuOpen} aria-controls="app-sidebar">
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="breadcrumb"><span>FinBuddy</span><span className="crumb-slash">/</span><strong>{t(navItems.find((item) => item.id === view)?.label ?? "Overview")}</strong></div>
          <div className="topbar-actions">
            {installPrompt && <button className="install-button" onClick={installApp}><Download size={15} /> Install app</button>}
            <button className="quiet-icon" onClick={() => changeView("reminders")} aria-label="Open reminders">
              <Bell size={18} />
              {data.reminders.daily && <span className="notification-dot" />}
            </button>
            <button className="top-avatar" onClick={() => changeView("profile")} aria-label="Open profile">{(data.settings.name || "F").slice(0, 1).toUpperCase()}</button>
          </div>
        </header>

        <div className="content-wrap">
          {view === "overview" && (
            <Overview
              t={t}
              greeting={greeting}
              displayName={displayName}
              balance={totalIncome - totalExpenses}
              monthlyIncome={monthlyIncome}
              monthlyExpenses={monthlyExpenses}
              totalSaved={totalSaved}
              overallProgress={overallProgress}
              transactions={data.transactions}
              budgets={data.budgets}
              goals={data.goals}
              onAdd={() => openModal("transaction")}
              onView={changeView}
              currency={data.settings.currency}
            />
          )}
          {view === "transactions" && (
            <TransactionsPage
              transactions={filteredTransactions}
              allTransactions={data.transactions}
              query={query}
              range={range}
              typeFilter={typeFilter}
              onQuery={setQuery}
              onRange={setRange}
              onType={setTypeFilter}
              onAdd={() => openModal("transaction")}
              onEdit={(item) => openModal("transaction", item)}
              onDelete={deleteTransaction}
              currency={data.settings.currency}
              t={t}
            />
          )}
          {view === "budgets" && (
            <BudgetsPage
              budgets={data.budgets}
              expenses={currentMonthTransactions.filter((item) => item.type === "expense")}
              onAdd={() => openModal("budget")}
              onEdit={(item) => openModal("budget", item)}
              onDelete={(item) => updateData((current) => ({ ...current, budgets: current.budgets.filter((budget) => budget.id !== item.id) }))}
              currency={data.settings.currency}
              monthLabel={monthLabel}
              t={t}
            />
          )}
          {view === "goals" && (
            <GoalsPage
              goals={data.goals}
              onAdd={() => openModal("goal")}
              onEdit={(item) => openModal("goal", item)}
              onFund={(goal) => { setSelectedGoal(goal); setModal("fund"); }}
              onDelete={(goal) => {
                if (window.confirm(`Delete “${goal.title}”?`)) updateData((current) => ({ ...current, goals: current.goals.filter((item) => item.id !== goal.id) }));
              }}
              currency={data.settings.currency}
              t={t}
            />
          )}
          {view === "insights" && (
            <InsightsPage
              transactions={data.transactions}
              analyticsRange={analyticsRange}
              setAnalyticsRange={setAnalyticsRange}
              onExport={exportCsv}
              currency={data.settings.currency}
              t={t}
            />
          )}
          {view === "learn" && (
            <AcademyPage
              completed={data.completedLessons}
              onOpen={(lesson) => { setSelectedLesson(lesson); setModal("lesson"); }}
              t={t}
            />
          )}
          {view === "reminders" && (
            <RemindersPage
              reminders={data.reminders}
              notificationPermission={"Notification" in window ? Notification.permission : "unsupported"}
              onUpdate={updateReminder}
              onPermission={askNotificationPermission}
              t={t}
            />
          )}
          {view === "profile" && (
            <ProfilePage
              settings={data.settings}
              onSave={saveSettings}
              onClear={clearLocalData}
              t={t}
            />
          )}
        </div>
        <footer className="app-footer">
          <span>FinBuddy <span className="footer-dot">•</span> Your money stays on this device.</span>
          <button onClick={() => changeView("profile")}><LockKeyhole size={13} /> Privacy & data</button>
        </footer>
      </main>
      <MobileNav view={view} onChange={changeView} t={t} />
      {toast && <div className="toast" role="status"><span className="toast-check"><Check size={14} /></span>{toast}</div>}
      {showFirstRun && (
        <ModalShell onClose={skipFirstRun}>
          <FirstRunSetup settings={data.settings} onSubmit={finishFirstRun} onSkip={skipFirstRun} />
        </ModalShell>
      )}
      {modal && (
        <ModalShell onClose={() => { setModal(null); setSelectedGoal(null); }}>
          {modal === "transaction" && (
            <TransactionForm
              key={(editing as Transaction | null)?.id ?? "new-transaction"}
              transaction={editing as Transaction | null}
              currency={data.settings.currency}
              onSubmit={saveTransaction}
              onClose={() => setModal(null)}
              t={t}
            />
          )}
          {modal === "budget" && (
            <BudgetForm budget={editing as Budget | null} budgets={data.budgets} currency={data.settings.currency} onSubmit={saveBudget} onClose={() => setModal(null)} t={t} />
          )}
          {modal === "goal" && (
            <GoalForm goal={editing as Goal | null} currency={data.settings.currency} onSubmit={saveGoal} onClose={() => setModal(null)} t={t} />
          )}
          {modal === "fund" && selectedGoal && (
            <FundForm goal={selectedGoal} currency={data.settings.currency} onSubmit={fundGoal} onClose={() => { setModal(null); setSelectedGoal(null); }} />
          )}
          {modal === "lesson" && selectedLesson && (
            <LessonModal
              lesson={selectedLesson}
              completed={data.completedLessons.includes(selectedLesson.id)}
              onComplete={() => {
                if (!selectedLesson) return;
                updateData((current) => ({ ...current, completedLessons: [...new Set([...current.completedLessons, selectedLesson.id])] }));
                setModal(null);
                notify("Lesson completed. Nice work.");
              }}
              onClose={() => setModal(null)}
            />
          )}
        </ModalShell>
      )}
    </div>
  );
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function NavButton({ item, active, onClick, t }: { item: (typeof navItems)[number]; active: boolean; onClick: () => void; t: (text: string) => string }) {
  const Icon = item.icon;
  return (
    <button className={`nav-link ${active ? "nav-link-active" : ""}`} onClick={onClick} aria-current={active ? "page" : undefined}>
      <Icon size={18} strokeWidth={active ? 2.2 : 1.8} /><span>{t(item.label)}</span>{active && <span className="active-mark" />}
    </button>
  );
}

function MobileNav({ view, onChange, t }: { view: View; onChange: (view: View) => void; t: (text: string) => string }) {
  const items = navItems.filter((item) => ["overview", "transactions", "budgets", "goals", "insights"].includes(item.id));
  return (
    <nav className="mobile-nav" aria-label="Quick navigation">
      {items.map((item) => {
        const Icon = item.icon;
        return <button key={item.id} className={view === item.id ? "mobile-nav-active" : ""} onClick={() => onChange(item.id)} aria-label={t(item.label)}>
          <Icon size={19} /><span>{t(item.label)}</span>
        </button>;
      })}
    </nav>
  );
}

function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div className="page-heading-copy"><h1>{title}</h1><p className="page-description">{description}</p></div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}

function Overview(props: {
  t: (text: string) => string; greeting: string; displayName: string;
  balance: number; monthlyIncome: number; monthlyExpenses: number; totalSaved: number; overallProgress: number;
  transactions: Transaction[]; budgets: Budget[]; goals: Goal[]; onAdd: () => void; onView: (view: View) => void; currency: string;
}) {
  const { t, greeting, displayName, balance, monthlyIncome, monthlyExpenses, totalSaved, overallProgress, transactions, budgets, goals, onAdd, onView, currency } = props;
  const budgetedExpenses = sumBy(budgets, (budget) =>
    sumBy(transactions.filter((item) => item.type === "expense" && item.category === budget.category && monthKey(item.date) === monthKey(todayISO())), (item) => item.amount),
  );
  const budgetRemaining = sumBy(budgets, (budget) => budget.limit) - budgetedExpenses;
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const trend = getDailySpend(transactions, 7);
  const largestBudget = budgets.reduce<Budget | null>((largest, item) => (item.limit > (largest?.limit ?? 0) ? item : largest), null);
  const spentForLargest = largestBudget ? sumBy(transactions.filter((item) => item.type === "expense" && item.category === largestBudget.category && monthKey(item.date) === monthKey(todayISO())), (item) => item.amount) : 0;
  return (
    <div className="page-enter">
      <div className="welcome-row">
        <div><h1>{t("Your month,")}<br /><span>{t("at a glance.")}</span></h1>
          <p className="welcome-context">{greeting}{displayName ? `, ${displayName}` : ""} <span className="tiny-sun">✳</span></p>
          <p className="welcome-copy">Income, spending and savings progress from your records.</p>
        </div>
        <button className="button button-dark" onClick={onAdd}><Plus size={17} /> {t("Add transaction")}</button>
      </div>

      <section className="overview-top-grid">
        <div className="balance-card">
          <div className="balance-card-top"><span className="balance-label">{t("Recorded balance")}</span><span className="balance-scope">All time</span></div>
          <div className="balance-main">{formatCurrency(balance, currency)}</div>
          <p className="balance-caption">{transactions.length ? "Income minus expenses across saved transactions." : "Record income and expenses to calculate your balance."}</p>
          <div className="balance-foot"><span>Transactions included</span><strong>{transactions.length}</strong></div>
        </div>
        <div className="weekly-card">
          <div className="card-title-row"><div><h2>Daily spending</h2></div><span className="chart-period">7 days <ChevronDown size={13} /></span></div>
          <WeeklyChart days={trend} currency={currency} />
          <div className="weekly-footer"><span><span className="legend-dot" /> Daily spend</span><strong>{formatCurrency(sumBy(trend, (item) => item.value), currency)}</strong></div>
        </div>
      </section>

      <section className="metric-grid">
        <MetricCard icon={ArrowDownLeft} label={t("Monthly income")} value={formatCurrency(monthlyIncome, currency)} note="This month" tone="green" />
        <MetricCard icon={TrendingDown} label={t("Monthly spending")} value={formatCurrency(monthlyExpenses, currency)} note={budgets.length ? budgetRemaining < 0 ? "Above combined budget limits" : `${formatCurrency(budgetRemaining, currency)} budget room left` : "No budgets set yet"} tone="peach" />
        <MetricCard icon={PiggyBank} label={t("Savings progress")} value={formatCurrency(totalSaved, currency)} note={goals.length ? `${Math.round(overallProgress)}% of your targets` : "No savings goals set"} tone="blue" />
      </section>

      <section className="dashboard-lower-grid">
        <div className="surface-card recent-card">
          <div className="section-title-row"><div><h2>{t("Recent transactions")}</h2></div><button className="text-button" onClick={() => onView("transactions")}>{t("View all")} <ArrowRight size={15} /></button></div>
          {recent.length ? <div className="transaction-list compact-list">
            {recent.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} currency={currency} />)}
          </div> : <EmptyState icon={CreditCard} title="No transactions yet" text="Add income or an expense to start your transaction history." actionLabel="Add a transaction" onAction={onAdd} compact />}
        </div>
        <div className="surface-card plan-card">
          <div className="section-title-row"><div><h2>Budget progress</h2></div><button className="round-arrow" onClick={() => onView("budgets")} aria-label="Open budgets"><ArrowUpRight size={17} /></button></div>
          {largestBudget ? <div className="budget-pulse-content">
            <div className="pulse-category"><span className="category-symbol" style={{ backgroundColor: categoryMeta[largestBudget.category]?.tint, color: categoryMeta[largestBudget.category]?.color }}><CategoryIcon category={largestBudget.category} size={19} /></span><div><strong>{largestBudget.category}</strong><small>This month</small></div></div>
            <div className="pulse-amounts"><strong>{formatCurrency(spentForLargest, currency)}</strong><span>of {formatCurrency(largestBudget.limit, currency)}</span></div>
            <ProgressBar value={spentForLargest} target={largestBudget.limit} />
            <p className="pulse-note">{spentForLargest >= largestBudget.limit ? `${formatCurrency(spentForLargest - largestBudget.limit, currency)} over this month's limit.` : `${formatCurrency(largestBudget.limit - spentForLargest, currency)} remaining this month.`}</p>
          </div> : <div className="plan-empty"><div className="plan-orbit"><Target size={23} /></div><p>No monthly budgets yet.</p><span>Set a category limit to track spending against it.</span><button className="button button-outline" onClick={() => onView("budgets")}><Plus size={15} /> Create a budget</button></div>}
        </div>
      </section>

      <section className="end-note">
        <div className="end-note-icon"><Sparkles size={18} /></div>
        <div><strong>Learn a practical money skill.</strong><p>Four short lessons cover needs, budgets, savings goals and safer payments.</p></div>
        <button className="text-button" onClick={() => onView("learn")}>View lessons <ArrowRight size={15} /></button>
      </section>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, note, tone }: { icon: LucideIcon; label: string; value: string; note: string; tone: string }) {
  return <article className={`metric-card metric-${tone}`}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={16} /></span></div><strong className="metric-value">{value}</strong><small>{note}</small></article>;
}

function getDailySpend(transactions: Transaction[], count: number): { label: string; value: number; date: string }[] {
  const dates = Array.from({ length: count }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (count - 1 - index));
    const day = localDate(date);
    return {
      date: day,
      label: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(date).slice(0, 2),
      value: sumBy(transactions.filter((item) => item.date === day && item.type === "expense"), (item) => item.amount),
    };
  });
  return dates;
}

function WeeklyChart({ days, currency }: { days: { label: string; value: number; date: string }[]; currency: string }) {
  const max = Math.max(1, ...days.map((item) => item.value));
  const hasData = days.some((item) => item.value > 0);
  const points = days.map((item, index) => `${24 + index * 43},${118 - (item.value / max) * 74}`).join(" ");
  return <div className="weekly-chart">
    <div className="chart-scale"><span>{formatCurrency(max, currency, true)}</span><span>{formatCurrency(max / 2, currency, true)}</span><span>{formatCurrency(0, currency)}</span></div>
    <svg viewBox="0 0 282 134" role="img" aria-label="Spending over the last seven days">
      <defs><linearGradient id="spendFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#b9f28c" stopOpacity=".34" /><stop offset="100%" stopColor="#b9f28c" stopOpacity=".02" /></linearGradient></defs>
      <path d="M22 48H276M22 84H276M22 118H276" className="chart-grid-line" />
      {hasData && <><polygon points={`24,118 ${points} 282,118`} fill="url(#spendFill)" /><polyline points={points} className="chart-line" /></>}
      {days.map((item, index) => <g key={item.date}><circle cx={24 + index * 43} cy={118 - (item.value / max) * 74} r={item.value ? 3.2 : 0} className="chart-point" /><text x={24 + index * 43} y="133" textAnchor="middle" className="chart-day">{item.label}</text></g>)}
      {!hasData && <text x="150" y="71" textAnchor="middle" className="chart-empty-label">Your week will take shape here</text>}
    </svg>
  </div>;
}

function EmptyState({ icon: Icon, title, text, actionLabel, onAction, compact = false }: { icon: LucideIcon; title: string; text: string; actionLabel?: string; onAction?: () => void; compact?: boolean }) {
  return <div className={`empty-state ${compact ? "empty-compact" : ""}`}><span className="empty-icon"><Icon size={21} /></span><strong>{title}</strong><p>{text}</p>{actionLabel && onAction && <button className="button button-outline" onClick={onAction}><Plus size={15} />{actionLabel}</button>}</div>;
}

function TransactionRow({ transaction, currency, onEdit, onDelete }: { transaction: Transaction; currency: string; onEdit?: () => void; onDelete?: () => void }) {
  const CategoryIcon = categoryMeta[transaction.category]?.icon ?? Ellipsis;
  const meta = categoryMeta[transaction.category] ?? categoryMeta.Other;
  return <div className="transaction-row">
    <span className="transaction-category-icon" style={{ color: meta.color, backgroundColor: meta.tint }}><CategoryIcon size={17} /></span>
    <span className="transaction-main"><strong>{transaction.note || transaction.category}</strong><small>{transaction.category} <span>·</span> {formatDate(transaction.date)}{transaction.payment && ` · ${transaction.payment}`}</small></span>
    <strong className={`transaction-amount ${transaction.type}`}>{transaction.type === "income" ? "+" : "−"}{formatCurrency(transaction.amount, currency)}</strong>
    {onEdit && <span className="row-actions"><button onClick={onEdit} aria-label={`Edit ${transaction.note || transaction.category}`}><Settings size={14} /></button>{onDelete && <button onClick={onDelete} aria-label={`Delete ${transaction.note || transaction.category}`}><Trash2 size={14} /></button>}</span>}
  </div>;
}

function CategoryIcon({ category, size = 18 }: { category: string; size?: number }) {
  const Icon = categoryMeta[category]?.icon ?? Ellipsis;
  return <Icon size={size} />;
}

function TransactionsPage(props: {
  transactions: Transaction[]; allTransactions: Transaction[]; query: string; range: Range; typeFilter: "all" | TransactionKind;
  onQuery: (value: string) => void; onRange: (value: Range) => void; onType: (value: "all" | TransactionKind) => void;
  onAdd: () => void; onEdit: (item: Transaction) => void; onDelete: (item: Transaction) => void; currency: string; t: (text: string) => string;
}) {
  const { transactions, allTransactions, query, range, typeFilter, onQuery, onRange, onType, onAdd, onEdit, onDelete, currency, t } = props;
  const ranges: { id: Range; label: string }[] = [{ id: "all", label: "All time" }, { id: "day", label: "Today" }, { id: "week", label: "7 days" }, { id: "month", label: "This month" }];
  return <div className="page-enter">
    <PageHeading title="Transactions" description="Add income or expenses, then search and filter your history." action={<button className="button button-dark" onClick={onAdd}><Plus size={17} /> {t("Add transaction")}</button>} />
    <section className="surface-card transaction-manager">
      <div className="transaction-toolbar">
        <div className="search-field"><Search size={17} /><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Search notes, category or payment" aria-label="Search transactions" />{query && <button onClick={() => onQuery("")} aria-label="Clear search"><X size={15} /></button>}</div>
        <div className="type-filters" aria-label="Filter by transaction type">
          {(["all", "expense", "income"] as const).map((filter) => <button key={filter} className={typeFilter === filter ? "filter-active" : ""} onClick={() => onType(filter)}>{filter === "all" ? "Everything" : filter === "expense" ? "Expenses" : "Income"}</button>)}
        </div>
      </div>
      <div className="range-tabs">{ranges.map((item) => <button key={item.id} className={range === item.id ? "range-active" : ""} onClick={() => onRange(item.id)}>{item.label}</button>)}</div>
      <div className="transaction-summary-line"><span><ListFilter size={15} /> {transactions.length} {transactions.length === 1 ? "record" : "records"} {range !== "all" ? `· ${ranges.find((item) => item.id === range)?.label}` : ""}</span><span>{allTransactions.length} saved in total</span></div>
      {transactions.length ? <div className="transaction-list full-list">{transactions.map((item) => <TransactionRow key={item.id} transaction={item} currency={currency} onEdit={() => onEdit(item)} onDelete={() => onDelete(item)} />)}</div> : <EmptyState icon={query ? Search : CreditCard} title={query ? "No matching records" : "Nothing recorded for this period"} text={query ? "Try a different search or clear the filters." : "Add income or an expense to start your history."} actionLabel={!allTransactions.length ? "Add your first transaction" : undefined} onAction={onAdd} />}
    </section>
    <p className="privacy-note"><LockKeyhole size={14} /> Your transactions are saved only in this browser on this device.</p>
  </div>;
}

function BudgetsPage(props: {
  budgets: Budget[]; expenses: Transaction[]; onAdd: () => void; onEdit: (budget: Budget) => void;
  onDelete: (budget: Budget) => void; currency: string; monthLabel: string; t: (text: string) => string;
}) {
  const { budgets, expenses, onAdd, onEdit, onDelete, currency, monthLabel, t } = props;
  const budgetTotal = sumBy(budgets, (budget) => budget.limit);
  const budgetedExpenses = sumBy(budgets, (budget) =>
    sumBy(expenses.filter((item) => item.category === budget.category), (item) => item.amount),
  );
  const remaining = budgetTotal - budgetedExpenses;
  const spendByCategory = (category: Category) => sumBy(expenses.filter((item) => item.category === category), (item) => item.amount);
  return <div className="page-enter">
    <PageHeading title="Budgets" description="Set monthly limits by category and compare them with recorded spending." action={<button className="button button-dark" onClick={onAdd} disabled={budgets.length >= EXPENSE_CATEGORIES.length}><Plus size={17} /> {t("Add budget")}</button>} />
    <section className="budget-summary-grid">
      <div className="budget-summary-card summary-dark"><span>Total planned</span><strong>{formatCurrency(budgetTotal, currency)}</strong><small>{monthLabel} · across {budgets.length} categories</small><span className="summary-icon"><Wallet size={19} /></span></div>
      <div className="budget-summary-card"><span>Spent in planned categories</span><strong>{formatCurrency(budgetedExpenses, currency)}</strong><small>Based on this month's expense records</small><span className="summary-icon summary-icon-peach"><ArrowUpRight size={18} /></span></div>
      <div className="budget-summary-card"><span>Planned room left</span><strong>{formatCurrency(remaining, currency)}</strong><small>{remaining < 0 ? "Spending is above your combined limits" : "Across your monthly category plans"}</small><span className="summary-icon summary-icon-green"><PiggyBank size={18} /></span></div>
    </section>
    {budgets.length ? <section className="budget-grid">{budgets.map((budget) => {
      const spent = spendByCategory(budget.category);
      const ratio = percent(spent, budget.limit);
      const meta = categoryMeta[budget.category] ?? categoryMeta.Other;
      return <article className="surface-card budget-category-card" key={budget.id}>
        <div className="budget-card-top"><span className="category-symbol" style={{ backgroundColor: meta.tint, color: meta.color }}><CategoryIcon category={budget.category} /></span><span className={`budget-status ${ratio >= 100 ? "status-over" : ratio >= 80 ? "status-near" : ""}`}>{ratio >= 100 ? "Over plan" : ratio >= 80 ? "Close to limit" : "On track"}</span><span className="menu-actions"><button aria-label={`Edit ${budget.category} budget`} onClick={() => onEdit(budget)}><Settings size={15} /></button><button aria-label={`Delete ${budget.category} budget`} onClick={() => onDelete(budget)}><Trash2 size={15} /></button></span></div>
        <h2>{budget.category}</h2><p className="budget-card-spent">{formatCurrency(spent, currency)} <span>spent</span></p>
        <ProgressBar value={spent} target={budget.limit} /><div className="budget-card-footer"><span>Monthly limit</span><strong>{formatCurrency(budget.limit, currency)}</strong></div>
        {ratio >= 80 && <p className={`budget-warning ${ratio >= 100 ? "warning-over" : ""}`}><CircleHelp size={14} />{ratio >= 100 ? "You have reached this category's limit." : "You're getting close to this category's limit."}</p>}
      </article>;
    })}</section> : <section className="surface-card spacious-empty"><EmptyState icon={Wallet} title="No budgets yet" text="Create a monthly limit for a spending category. You can revise it at any time." actionLabel="Set your first budget" onAction={onAdd} /></section>}
    <section className="comparison-card"><div className="comparison-icon"><TrendingUp size={18} /></div><div><strong>Planned versus actual</strong><p>{budgets.length ? `You've planned ${formatCurrency(budgetTotal, currency)} and spent ${formatCurrency(budgetedExpenses, currency)} in those categories this month.` : "Once you add budgets, your planned and actual spending will be compared here."}</p></div><span className="comparison-period">{monthLabel}</span></section>
  </div>;
}

function ProgressBar({ value, target, className = "" }: { value: number; target: number; className?: string }) {
  const ratio = percent(value, target);
  return <div className={`progress-track ${ratio >= 100 ? "progress-over" : ratio >= 80 ? "progress-near" : ""} ${className}`} role="progressbar" aria-valuenow={Math.round(ratio)} aria-valuemin={0} aria-valuemax={100} aria-label="Budget or savings progress"><span style={{ transform: `scaleX(${ratio / 100})` }} /></div>;
}

function GoalsPage(props: { goals: Goal[]; onAdd: () => void; onEdit: (goal: Goal) => void; onFund: (goal: Goal) => void; onDelete: (goal: Goal) => void; currency: string; t: (text: string) => string }) {
  const { goals, onAdd, onEdit, onFund, onDelete, currency, t } = props;
  const saved = sumBy(goals, (goal) => goal.saved);
  const target = sumBy(goals, (goal) => goal.target);
  return <div className="page-enter">
    <PageHeading title="Savings goals" description="Set a target amount and date, then record contributions as you save." action={<button className="button button-dark" onClick={onAdd}><Plus size={17} /> {t("Create a goal")}</button>} />
    <section className="goals-overview">
      <div className="goals-total-card"><span className="goal-total-icon"><Target size={19} /></span><p>Across your goals</p><strong>{formatCurrency(saved, currency)}</strong><div><span>{formatCurrency(saved, currency)} saved</span><span>{formatCurrency(target, currency)} target</span></div><ProgressBar value={saved} target={target} className="goal-total-progress" /></div>
      <div className="goals-note"><span className="goals-note-icon"><ShieldCheck size={18} /></span><p>Contributions are entered manually. FinBuddy does not move money.</p><span>Manual tracking only</span></div>
    </section>
    {goals.length ? <section className="goal-grid">{goals.map((goal, index) => {
      const ratio = percent(goal.saved, goal.target);
      return <article className={`surface-card goal-card goal-card-${index % 3}`} key={goal.id}>
        <div className="goal-card-top"><span className={`goal-symbol goal-symbol-${index % 3}`}><Target size={18} /></span><span className="menu-actions"><button onClick={() => onEdit(goal)} aria-label={`Edit ${goal.title}`}><Settings size={15} /></button><button onClick={() => onDelete(goal)} aria-label={`Delete ${goal.title}`}><Trash2 size={15} /></button></span></div>
        <h2>{goal.title}</h2>{goal.due && <p className="goal-due"><CalendarDays size={14} /> Target date · {formatDate(goal.due)}</p>}
        <div className="goal-amounts"><strong>{formatCurrency(goal.saved, currency)}</strong><span>of {formatCurrency(goal.target, currency)}</span></div>
        <ProgressBar value={goal.saved} target={goal.target} />
        <div className="goal-bottom"><span>{ratio >= 100 ? "Target reached" : `${Math.round(ratio)}% saved`}</span><button className="button button-outline button-small" onClick={() => onFund(goal)}><Plus size={14} /> Add savings</button></div>
      </article>;
    })}</section> : <section className="surface-card spacious-empty"><EmptyState icon={PiggyBank} title="No savings goals yet" text="Create a goal with a target amount and optionally a target date. Record contributions as you save." actionLabel="Create your first goal" onAction={onAdd} /></section>}
  </div>;
}

function InsightsPage(props: { transactions: Transaction[]; analyticsRange: "week" | "month"; setAnalyticsRange: (value: "week" | "month") => void; onExport: () => void; currency: string; t: (text: string) => string }) {
  const { transactions, analyticsRange, setAnalyticsRange, onExport, currency } = props;
  const filtered = transactions.filter((item) => item.type === "expense" && (analyticsRange === "month" ? monthKey(item.date) === monthKey(todayISO()) : isWithinRange(item.date, "week")));
  const categories = EXPENSE_CATEGORIES.map((category) => ({ category, value: sumBy(filtered.filter((item) => item.category === category), (item) => item.amount) }))
    .filter((item) => item.value > 0).sort((a, b) => b.value - a.value);
  const total = sumBy(filtered, (item) => item.amount);
  const incomes = transactions.filter((item) => item.type === "income" && (analyticsRange === "month" ? monthKey(item.date) === monthKey(todayISO()) : isWithinRange(item.date, "week")));
  const incomeTotal = sumBy(incomes, (item) => item.amount);
  return <div className="page-enter">
    <PageHeading title="Insights" description="Review spending categories and compare recorded income with expenses." action={<button className="button button-outline" onClick={onExport}><Download size={16} /> Download CSV</button>} />
    <section className="insights-tabs"><span>Explore</span><button className={analyticsRange === "week" ? "filter-active" : ""} onClick={() => setAnalyticsRange("week")}>This week</button><button className={analyticsRange === "month" ? "filter-active" : ""} onClick={() => setAnalyticsRange("month")}>This month</button></section>
    <section className="insights-top-grid">
      <div className="surface-card category-chart-card"><div className="section-title-row"><div><h2>Spending by category</h2></div><span className="round-icon-soft"><ShoppingBag size={16} /></span></div>
        {categories.length ? <div className="donut-layout"><DonutChart categories={categories} total={total} currency={currency} /><div className="donut-legend">{categories.slice(0, 5).map((item) => {
          const meta = categoryMeta[item.category] ?? categoryMeta.Other;
          return <div key={item.category}><span className="donut-legend-name"><i style={{ backgroundColor: meta.color }} />{item.category}</span><strong>{formatCurrency(item.value, currency)}</strong></div>;
        })}</div></div> : <EmptyState icon={ShoppingBag} title="No category data yet" text="Add expense transactions to see totals by category." compact />}
      </div>
      <div className="surface-card income-expense-card"><div className="section-title-row"><div><h2>Income and expenses</h2></div><span className="round-icon-soft"><ArrowDownLeft size={16} /></span></div>
        <div className="compare-total-row"><span>Recorded this {analyticsRange === "week" ? "week" : "month"}</span><strong>{formatCurrency(incomeTotal, currency)} <small>in</small></strong></div>
        <div className="compare-bars"><div className="compare-bar-row"><span>Income</span><div className="compare-bar-track"><i className="compare-income" style={{ width: `${Math.max(3, percent(incomeTotal, Math.max(incomeTotal, total))) }%` }} /></div><strong>{formatCurrency(incomeTotal, currency, true)}</strong></div><div className="compare-bar-row"><span>Expenses</span><div className="compare-bar-track"><i className="compare-expense" style={{ width: `${Math.max(3, percent(total, Math.max(incomeTotal, total))) }%` }} /></div><strong>{formatCurrency(total, currency, true)}</strong></div></div>
        <div className="compare-insight"><span className="insight-spark"><Sparkles size={14} /></span>{incomeTotal || total ? `${formatCurrency(incomeTotal - total, currency)} net across this period.` : "Your income and expense comparison will build as you add records."}</div>
      </div>
    </section>
    <section className="surface-card trend-card"><div className="section-title-row"><div><h2>Daily spending</h2></div><span className="chart-period">{analyticsRange === "week" ? "Last 7 days" : "This month"}</span></div><SpendingBars transactions={transactions} range={analyticsRange} currency={currency} /></section>
    <div className="insights-footnote"><Lightbulb size={16} /><span>Charts use the transactions you have entered. No bank accounts are connected.</span></div>
  </div>;
}

function DonutChart({ categories, total, currency }: { categories: { category: string; value: number }[]; total: number; currency: string }) {
  const circumference = 2 * Math.PI * 64;
  let offset = 0;
  return <div className="donut-wrap"><svg viewBox="0 0 160 160" role="img" aria-label={`Total spending ${formatCurrency(total, currency)}`}><circle className="donut-base" cx="80" cy="80" r="64" />
    {categories.map((item) => {
      const length = (item.value / total) * circumference;
      const meta = categoryMeta[item.category] ?? categoryMeta.Other;
      const circle = <circle key={item.category} cx="80" cy="80" r="64" fill="none" stroke={meta.color} strokeWidth="17" strokeDasharray={`${Math.max(0, length - 2)} ${circumference - Math.max(0, length - 2)}`} strokeDashoffset={-offset} transform="rotate(-90 80 80)" />;
      offset += length;
      return circle;
    })}
    <text x="80" y="75" textAnchor="middle" className="donut-label">TOTAL</text><text x="80" y="96" textAnchor="middle" className="donut-total">{formatCurrency(total, currency, true)}</text></svg></div>;
}

function SpendingBars({ transactions, range, currency }: { transactions: Transaction[]; range: "week" | "month"; currency: string }) {
  const points = range === "week" ? getDailySpend(transactions, 7) : getDailySpend(transactions, 30);
  const max = Math.max(1, ...points.map((item) => item.value));
  return <div className={`spending-bars ${range === "month" ? "spending-bars-month" : ""}`}>
    {points.map((point) => <div className="spending-bar-column" key={point.date} title={`${formatDate(point.date)} · ${formatCurrency(point.value, currency)}`}><span className="bar-amount">{range === "week" && point.value ? formatCurrency(point.value, currency, true) : ""}</span><div className="bar-well"><i style={{ transform: `scaleY(${Math.max(point.value ? 7 : 2, (point.value / max) * 100) / 100})` }} /></div><small>{range === "week" ? point.label : new Date(`${point.date}T00:00:00`).getDate() % 5 === 1 ? new Date(`${point.date}T00:00:00`).getDate() : ""}</small></div>)}
  </div>;
}

function AcademyPage({ completed, onOpen, t }: { completed: string[]; onOpen: (lesson: (typeof lessons)[number]) => void; t: (text: string) => string }) {
  return <div className="page-enter">
    <PageHeading title="Financial lessons" description="Short lessons on budgeting, saving and safer spending." />
    <section className="academy-hero">
      <div className="academy-hero-copy"><h2>Start with one lesson.</h2><p>Each lesson ends with a short quiz.</p></div>
      <div className="academy-progress">
        <div className="academy-progress-copy"><strong>Course progress</strong><span>{completed.length} of {lessons.length} lessons complete</span></div>
        <progress className="academy-progress-bar" value={completed.length} max={lessons.length} aria-label="Lessons completed" />
      </div>
    </section>
    <div className="lesson-section-head"><h2>Lessons</h2></div>
    <section className="lesson-grid">{lessons.map((lesson, index) => {
      const Icon = lesson.icon;
      const isComplete = completed.includes(lesson.id);
      return <article key={lesson.id} className={`surface-card lesson-card lesson-${index}`}>
        <div className="lesson-card-top"><span className="lesson-icon" style={{ backgroundColor: lesson.color }}><Icon size={20} /></span>{isComplete ? <span className="lesson-done"><BadgeCheck size={14} /> Done</span> : <span className="lesson-time">{lesson.minutes} read</span>}</div>
        <h3>{lesson.title}</h3><p className="lesson-category">{lesson.category}</p>
        <p className="lesson-excerpt">{lesson.text}</p>
        <button className="lesson-link" onClick={() => onOpen(lesson)}>{isComplete ? "Read again" : t("Start lesson")} <ArrowRight size={15} /></button>
      </article>;
    })}</section>
    {completed.length >= 3 && <div className="badge-banner"><span><BadgeCheck size={20} /></span><div><strong>Mindful Money badge earned</strong><small>Three lessons completed.</small></div></div>}
  </div>;
}

function RemindersPage(props: { reminders: ReminderSettings; notificationPermission: string; onUpdate: (key: keyof ReminderSettings, value: boolean | string) => void; onPermission: () => void; t: (text: string) => string }) {
  const { reminders, notificationPermission, onUpdate, onPermission, t } = props;
  const choices: { key: keyof Omit<ReminderSettings, "time">; icon: LucideIcon; title: string; description: string }[] = [
    { key: "daily", icon: CreditCard, title: "Daily transaction reminder", description: "Record today's income or spending." },
    { key: "savings", icon: PiggyBank, title: "Savings goal reminder", description: "Review saved amounts and remaining targets." },
    { key: "budget", icon: Wallet, title: "Budget limit warning", description: "See an in-app warning when a category nears its limit." },
    { key: "summary", icon: FileChartColumn, title: "Monthly summary", description: "Review the transactions recorded this month." },
  ];
  return <div className="page-enter">
    <PageHeading title="Reminders" description="Choose which reminders appear while FinBuddy is open." />
    <section className="reminder-layout">
      <div className="surface-card reminder-list">{choices.map((choice) => {
        const Icon = choice.icon;
        return <div className="reminder-row" key={choice.key}><span className="reminder-icon"><Icon size={18} /></span><div className="reminder-copy"><strong>{t(choice.title)}</strong><p>{choice.description}</p></div><button className={`toggle ${reminders[choice.key] ? "toggle-on" : ""}`} role="switch" aria-checked={reminders[choice.key]} aria-label={t(choice.title)} onClick={() => onUpdate(choice.key, !reminders[choice.key])}><span /></button></div>;
      })}</div>
      <aside className="surface-card reminder-side"><div className="reminder-art"><Bell size={25} /><span className="bell-orbit orbit-a" /><span className="bell-orbit orbit-b" /></div><h2>Notification timing</h2><p>Reminder preferences stay on this device. Daily notifications can appear only while FinBuddy is open.</p>
        <label className="time-field">Daily reminder time<input type="time" value={reminders.time} onChange={(event) => onUpdate("time", event.target.value)} /></label>
        <div className="permission-note"><span className={`permission-dot ${notificationPermission === "granted" ? "permission-granted" : ""}`} /><span>{notificationPermission === "granted" ? "Browser notifications are enabled" : notificationPermission === "denied" ? "Notifications are blocked in browser settings" : "Browser notifications are optional"}</span></div>
        {notificationPermission !== "granted" && notificationPermission !== "unsupported" && <button className="button button-outline full-width" onClick={onPermission}><Bell size={15} /> Enable notifications</button>}
        {notificationPermission === "unsupported" && <p className="support-note">This browser doesn't support push notifications. Your preferences are still saved in the app.</p>}
      </aside>
    </section>
    <p className="privacy-note"><ShieldCheck size={14} /> No reminder is sent to a server. We check the daily time while the app is open.</p>
  </div>;
}

function ProfilePage({ settings, onSave, onClear, t }: { settings: FinBuddyData["settings"]; onSave: (event: FormEvent<HTMLFormElement>) => void; onClear: () => void; t: (text: string) => string }) {
  return <div className="page-enter">
    <PageHeading title="Profile and preferences" description="Choose your user type, currency, language and appearance." />
    <div className="profile-layout"><form className="surface-card preferences-card" onSubmit={onSave}>
      <div className="section-title-row"><div><h2>{t("About you")}</h2></div><span className="round-icon-soft"><Settings size={17} /></span></div>
      <label className="form-field"><span>Your name <small>Optional</small></span><input name="name" defaultValue={settings.name} placeholder="What should we call you?" maxLength={60} /></label>
      <label className="form-field"><span>I'm using FinBuddy as</span><select name="userType" defaultValue={settings.userType}><option>Teenager</option><option>College student</option><option>Parent</option><option>Working adult</option><option>Other</option></select></label>
      <label className="form-field"><span>Preferred currency</span><select name="currency" defaultValue={settings.currency}><option value="INR">Indian Rupee · INR (₹)</option><option value="USD">US Dollar · USD ($)</option><option value="EUR">Euro · EUR (€)</option><option value="GBP">British Pound · GBP (£)</option><option value="AED">UAE Dirham · AED</option><option value="CAD">Canadian Dollar · CAD</option><option value="AUD">Australian Dollar · AUD</option></select></label>
      <label className="form-field"><span>Language</span><select name="language" defaultValue={settings.language}><option>English</option><option>Hindi</option></select></label>
      <label className="form-field"><span>Appearance</span><select name="theme" defaultValue={settings.theme}><option value="light">Light</option><option value="dark">Dark</option></select></label>
      <button className="button button-dark settings-submit" type="submit"><Check size={16} /> {t("Save changes")}</button>
    </form>
      <aside className="profile-right"><div className="surface-card profile-privacy-card"><span className="privacy-large"><ShieldCheck size={22} /></span><h2>Data stays in this browser.</h2><p>FinBuddy stores entries in this browser's local storage. It does not connect to your bank, sync to the cloud or track analytics.</p><div className="privacy-detail"><LockKeyhole size={15} /><span>Stored on this device</span><Check size={15} /></div><div className="privacy-detail"><Landmark size={15} /><span>No bank connection</span><Check size={15} /></div></div>
        <div className="surface-card data-control-card"><div className="data-control-head"><span><ShieldCheck size={17} /></span><strong>Data controls</strong></div><p>Download a transaction CSV from Insights or delete the records stored in this browser.</p><button className="danger-button" onClick={onClear}><Trash2 size={15} /> Delete local data</button></div>
      </aside>
    </div>
  </div>;
}

function FirstRunSetup({ settings, onSubmit, onSkip }: { settings: FinBuddyData["settings"]; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onSkip: () => void }) {
  return <form onSubmit={onSubmit}>
    <ModalHeader title="Set up FinBuddy" onClose={onSkip} />
    <p className="modal-intro">Choose your user type and currency. Your details stay on this device and can be changed later.</p>
    <label className="form-field"><span>Your name <small>Optional</small></span><input name="name" autoComplete="name" defaultValue={settings.name} placeholder="What should we call you?" maxLength={60} /></label>
    <label className="form-field"><span>I'm using FinBuddy as</span><select name="userType" defaultValue={settings.userType}><option>Teenager</option><option>College student</option><option>Parent</option><option>Working adult</option><option>Other</option></select></label>
    <label className="form-field"><span>Preferred currency</span><select name="currency" defaultValue={settings.currency}><option value="INR">Indian Rupee · INR (₹)</option><option value="USD">US Dollar · USD ($)</option><option value="EUR">Euro · EUR (€)</option><option value="GBP">British Pound · GBP (£)</option><option value="AED">UAE Dirham · AED</option><option value="CAD">Canadian Dollar · CAD</option><option value="AUD">Australian Dollar · AUD</option></select></label>
    <div className="modal-actions"><button type="button" className="button button-outline" onClick={onSkip}>Skip for now</button><button type="submit" className="button button-dark">Continue to dashboard</button></div>
  </form>;
}

function ModalShell({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const firstInput = panelRef.current?.querySelector<HTMLElement>("[autofocus]");
    (firstInput ?? panelRef.current?.querySelector<HTMLElement>("button, input, select"))?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((element) => element.offsetParent !== null);
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
      previousFocus?.focus();
    };
  }, []);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCloseRef.current(); }}><div ref={panelRef} className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-heading">{children}</div></div>;
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return <div className="modal-header"><div><h2 id="modal-heading">{title}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={20} /></button></div>;
}

function TransactionForm({ transaction, currency, onSubmit, onClose, t }: { transaction: Transaction | null; currency: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onClose: () => void; t: (text: string) => string }) {
  const [kind, setKind] = useState<TransactionKind>(transaction?.type ?? "expense");
  const options = kind === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  return <form onSubmit={onSubmit}>
    <ModalHeader title={transaction ? "Edit transaction" : "Add a transaction"} onClose={onClose} />
    <div className="segmented-control"><button type="button" className={kind === "expense" ? "segment-active" : ""} onClick={() => setKind("expense")}><ArrowUpRight size={15} /> {t("Expense")}</button><button type="button" className={kind === "income" ? "segment-income-active" : ""} onClick={() => setKind("income")}><ArrowDownLeft size={15} /> {t("Income")}</button></div>
    <input type="hidden" name="type" value={kind} />
    <label className="form-field amount-field"><span>{t("Amount")}</span><div className="amount-input"><span>{currencySymbol(currency)}</span><input name="amount" type="number" min="1" step="1" placeholder="0" defaultValue={transaction?.amount ?? ""} required autoFocus /></div></label>
    <div className="form-two-cols"><label className="form-field"><span>{t("Category")}</span><select name="category" defaultValue={transaction?.category ?? options[0]} key={kind}>{options.map((category) => <option key={category}>{category}</option>)}</select></label><label className="form-field"><span>{t("Date")}</span><input name="date" type="date" defaultValue={transaction?.date ?? todayISO()} required /></label></div>
    <label className="form-field"><span>{t("Short note")} <small>Optional</small></span><input name="note" defaultValue={transaction?.note ?? ""} placeholder={kind === "expense" ? "e.g. Lunch with friends" : "e.g. Part-time work"} maxLength={100} /></label>
    <label className="form-field"><span>{t("Payment method")}</span><select name="payment" defaultValue={transaction?.payment ?? "UPI"}><option>UPI</option><option>Cash</option><option>Debit card</option><option>Credit card</option><option>Bank transfer</option><option>Other</option></select></label>
    <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>{t("Cancel")}</button><button type="submit" className="button button-dark"><Check size={15} /> {transaction ? t("Save changes") : t("Save transaction")}</button></div>
  </form>;
}

function BudgetForm({ budget, budgets, currency, onSubmit, onClose, t }: { budget: Budget | null; budgets: Budget[]; currency: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onClose: () => void; t: (text: string) => string }) {
  const available = EXPENSE_CATEGORIES.filter((category) => category === budget?.category || !budgets.some((item) => item.category === category));
  return <form onSubmit={onSubmit}><ModalHeader title={budget ? "Edit category budget" : "Add a budget"} onClose={onClose} /><p className="modal-intro">Choose a spending category and enter its monthly limit.</p>
    <label className="form-field"><span>Spending category</span><select name="category" defaultValue={budget?.category ?? available[0]}>{available.map((category) => <option key={category}>{category}</option>)}</select></label>
    <label className="form-field amount-field"><span>Monthly limit</span><div className="amount-input"><span>{currencySymbol(currency)}</span><input name="limit" type="number" min="1" step="1" defaultValue={budget?.limit ?? ""} placeholder="0" required autoFocus /></div></label>
    <p className="modal-hint"><Lightbulb size={15} /> You can change this limit at any time.</p>
    <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>{t("Cancel")}</button><button type="submit" className="button button-dark"><Check size={15} /> {budget ? t("Save changes") : t("Save monthly budget")}</button></div>
  </form>;
}

function GoalForm({ goal, currency, onSubmit, onClose, t }: { goal: Goal | null; currency: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onClose: () => void; t: (text: string) => string }) {
  return <form onSubmit={onSubmit}><ModalHeader title={goal ? "Edit your goal" : "Create a savings goal"} onClose={onClose} /><p className="modal-intro">Set a target amount and, optionally, a target date. Record contributions as you save.</p>
    <label className="form-field"><span>Goal name</span><input name="title" defaultValue={goal?.title ?? ""} placeholder="e.g. New laptop, rainy-day fund" maxLength={60} required autoFocus /></label>
    <label className="form-field amount-field"><span>Target amount</span><div className="amount-input"><span>{currencySymbol(currency)}</span><input name="target" type="number" min="1" step="1" defaultValue={goal?.target ?? ""} placeholder="0" required /></div></label>
    <label className="form-field"><span>Target date <small>Optional</small></span><input name="due" type="date" min={goal ? undefined : todayISO()} defaultValue={goal?.due ?? ""} /></label>
    {goal && <p className="modal-hint"><PiggyBank size={15} /> Your saved progress ({formatCurrency(goal.saved, currency)}) stays in this goal.</p>}
    <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>{t("Cancel")}</button><button type="submit" className="button button-dark"><Check size={15} /> {goal ? t("Save changes") : t("Create goal")}</button></div>
  </form>;
}

function FundForm({ goal, currency, onSubmit, onClose }: { goal: Goal; currency: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  return <form onSubmit={onSubmit}><ModalHeader title="Record savings" onClose={onClose} /><p className="modal-intro">This updates <strong>{goal.title}</strong> only; it does not transfer money or change your available balance.</p>
    <div className="fund-progress"><span>Already saved</span><strong>{formatCurrency(goal.saved, currency)} <small>of {formatCurrency(goal.target, currency)}</small></strong><ProgressBar value={goal.saved} target={goal.target} /></div>
    <label className="form-field amount-field"><span>Amount to add</span><div className="amount-input"><span>{currency === "INR" ? "₹" : currency}</span><input name="amount" type="number" min="1" step="1" placeholder="0" required autoFocus /></div></label>
    <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button type="submit" className="button button-dark"><Plus size={15} /> Record savings</button></div>
  </form>;
}

function LessonModal({ lesson, completed, onComplete, onClose }: { lesson: (typeof lessons)[number]; completed: boolean; onComplete: () => void; onClose: () => void }) {
  const [answer, setAnswer] = useState<number | null>(null);
  const Icon = lesson.icon;
  return <div className="lesson-modal-content"><ModalHeader title={lesson.title} onClose={onClose} />
    <span className="lesson-modal-icon" style={{ backgroundColor: lesson.color }}><Icon size={22} /></span><p className="lesson-body-copy">{lesson.text}</p><div className="lesson-tip"><Sparkles size={17} /><div><strong>Try this</strong><p>{lesson.tip}</p></div></div>
    <fieldset className="quiz-fieldset"><legend>Quiz</legend><p>{lesson.question}</p>{lesson.answers.map((item, index) => <label key={item} className={`quiz-answer ${answer === index ? "quiz-answer-selected" : ""} ${answer === index && answer === lesson.correct ? "quiz-answer-correct" : ""}`}><input type="radio" name="quiz" value={index} checked={answer === index} onChange={() => setAnswer(index)} /><span>{item}</span>{answer === index && answer === lesson.correct && <Check size={16} />}</label>)}
      {answer !== null && <p className={`quiz-feedback ${answer === lesson.correct ? "quiz-feedback-good" : ""}`}>{answer === lesson.correct ? "Correct." : "That answer does not match the lesson. Review the text and try again."}</p>}
    </fieldset>
    <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Close</button><button type="button" className="button button-dark" disabled={answer !== lesson.correct} onClick={onComplete}><BadgeCheck size={16} /> {completed ? "Complete again" : "Mark complete"}</button></div>
  </div>;
}

export default App;
