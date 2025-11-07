
export enum View {
  DASHBOARD = 'ড্যাশবোর্ড',
  HISTORY = 'হিস্টোরি',
  TRACKER = 'ট্র্যাকার',
  SETTINGS = 'সেটিংস',
}

export interface UserSettings {
  monthlySalary: number;
  dailyWorkHours: number;
  overtimeRateMultiplier: number;
  pin: string;
  name: string;
}

export interface OvertimeEntry {
  id: string;
  date: string; // ISO string
  hours: number;
  pay: number;
}

export interface Expense {
  id: string;
  date: string; // ISO string
  category: string;
  amount: number;
  description: string;
}
