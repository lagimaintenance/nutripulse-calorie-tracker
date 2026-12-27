import { ActivityLevel, GoalType, Sex, UserProfile } from '../types';

export function todayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatDisplayDate(dateStr: string): string {
  const today = todayDateString();
  if (dateStr === today) return 'Today';
  if (dateStr === shiftDate(today, -1)) return 'Yesterday';
  if (dateStr === shiftDate(today, 1)) return 'Tomorrow';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  if (!heightCm || heightCm <= 0 || !weightKg || weightKg <= 0) return 0;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function getBMICategory(bmi: number): {
  label: string;
  colorClass: string;
  badgeBg: string;
} {
  if (bmi <= 0) return { label: '—', colorClass: 'text-slate-500', badgeBg: 'bg-slate-100 text-slate-600' };
  if (bmi < 18.5) return { label: 'Underweight', colorClass: 'text-sky-600', badgeBg: 'bg-sky-100 text-sky-800' };
  if (bmi < 25) return { label: 'Healthy Weight', colorClass: 'text-emerald-600', badgeBg: 'bg-emerald-100 text-emerald-800' };
  if (bmi < 30) return { label: 'Overweight', colorClass: 'text-amber-600', badgeBg: 'bg-amber-100 text-amber-800' };
  return { label: 'Obese', colorClass: 'text-rose-600', badgeBg: 'bg-rose-100 text-rose-800' };
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function calculateRecommendedCap(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activityLevel: ActivityLevel;
  goalType: GoalType;
}): {
  bmr: number;
  tdee: number;
  calorieCap: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
} {
  const { weightKg, heightCm, age, sex, activityLevel, goalType } = params;
  // Mifflin-St Jeor Equation
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = Math.round(sex === 'male' ? base + 5 : base - 161);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);

  let calorieCap = tdee;
  if (goalType === 'lose') calorieCap = Math.max(1200, tdee - 450);
  if (goalType === 'gain') calorieCap = tdee + 350;

  // Macro split: 25% protein, 45% carbs, 30% fat
  const proteinGoalG = Math.round((calorieCap * 0.25) / 4);
  const carbsGoalG = Math.round((calorieCap * 0.45) / 4);
  const fatGoalG = Math.round((calorieCap * 0.30) / 9);

  return { bmr, tdee, calorieCap, proteinGoalG, carbsGoalG, fatGoalG };
}

export const DEFAULT_PROFILE: Omit<UserProfile, 'ownerId' | 'updatedAt'> = {
  heightCm: 170,
  weightKg: 72,
  targetWeightKg: 65,
  age: 28,
  sex: 'male',
  activityLevel: 'moderate',
  goalType: 'lose',
  dailyCalorieCap: 1950,
  waterGoalMl: 2500,
  proteinGoalG: 122,
  carbsGoalG: 219,
  fatGoalG: 65,
};
