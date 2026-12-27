export type TransactionKind = "income" | "expense";
export type Category =
  | "Food"
  | "Transport"
  | "Shopping"
  | "Education"
  | "Bills"
  | "Entertainment"
  | "Salary"
  | "Freelance"
  | "Other";

export interface Transaction {
  id: string;
  type: TransactionKind;
  amount: number;
  category: Category;
  note: string;
  date: string;
  payment: string;
}

export interface Budget {
  id: string;
  category: Category;
  limit: number;
}

export interface Goal {
  id: string;
  title: string;
  target: number;
  saved: number;
  due: string;
}

export interface Settings {
  name: string;
  userType: string;
  currency: string;
  language: string;
  theme: "light" | "dark";
}

export interface ReminderSettings {
  daily: boolean;
  savings: boolean;
  budget: boolean;
  summary: boolean;
  time: string;
}

export interface FinBuddyData {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  completedLessons: string[];
  settings: Settings;
  reminders: ReminderSettings;
}

export const STORAGE_KEY = "finbuddy-data-v1";

export const DEFAULT_DATA: FinBuddyData = {
  transactions: [],
  budgets: [],
  goals: [],
  completedLessons: [],
  settings: {
    name: "",
    userType: "College student",
    currency: "INR",
    language: "English",
    theme: "light",
  },
  reminders: {
    daily: false,
    savings: false,
    budget: true,
    summary: false,
    time: "20:00",
  },
};

export const EXPENSE_CATEGORIES: Category[] = [
  "Food",
  "Transport",
  "Shopping",
  "Education",
  "Bills",
  "Entertainment",
  "Other",
];

export const INCOME_CATEGORIES: Category[] = ["Salary", "Freelance", "Other"];

export function readSavedData(): FinBuddyData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed: Partial<FinBuddyData> = JSON.parse(raw);
    return {
      ...DEFAULT_DATA,
      ...parsed,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      settings: { ...DEFAULT_DATA.settings, ...parsed.settings },
      reminders: { ...DEFAULT_DATA.reminders, ...parsed.reminders },
    };
  } catch {
    console.error("FinBuddy could not read saved data from this browser's local storage.");
    return DEFAULT_DATA;
  }
}

export function makeId(): string {
  return crypto.randomUUID();
}

export function todayISO(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function sumBy<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((total, item) => total + pick(item), 0);
}
