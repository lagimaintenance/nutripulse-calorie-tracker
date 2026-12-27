export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalType = 'lose' | 'maintain' | 'gain';

export interface UserProfile {
  ownerId: string;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  age: number;
  sex: Sex;
  activityLevel: ActivityLevel;
  goalType: GoalType;
  dailyCalorieCap: number;
  waterGoalMl: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  updatedAt: string;
}

export interface FoodLog {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  serving: string;
  createdAt: string;
}

export interface WaterLog {
  id: string;
  ownerId: string;
  date: string;
  amountMl: number;
  createdAt: string;
}

export interface ExerciseLog {
  id: string;
  ownerId: string;
  date: string;
  name: string;
  caloriesBurned: number;
  durationMin: number;
  createdAt: string;
}

export interface WeightLog {
  id: string;
  ownerId: string;
  date: string;
  weightKg: number;
  bmi: number;
  createdAt: string;
}

export interface FoodPreset {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  serving: string;
  category: string;
  source?: 'estimate' | 'openfoodfacts';
  per100g?: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

export interface ExercisePreset {
  name: string;
  met: number;
}
