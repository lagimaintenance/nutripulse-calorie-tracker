import { ExercisePreset, FoodPreset } from '../types';

export const FOOD_CATALOG: FoodPreset[] = [
  { name: 'Oatmeal with Berries', calories: 280, proteinG: 9, carbsG: 48, fatG: 6, serving: '1 bowl (250g)', category: 'Breakfast', source: 'estimate', per100g: { calories: 112, proteinG: 3.6, carbsG: 19.2, fatG: 2.4 } },
  { name: 'Boiled Eggs (2 pcs)', calories: 155, proteinG: 13, carbsG: 1, fatG: 11, serving: '2 large eggs (100g)', category: 'Breakfast', source: 'estimate', per100g: { calories: 155, proteinG: 13, carbsG: 1.1, fatG: 10.6 } },
  { name: 'Avocado Toast', calories: 310, proteinG: 9, carbsG: 30, fatG: 18, serving: '1 slice (150g)', category: 'Breakfast', source: 'estimate', per100g: { calories: 207, proteinG: 6, carbsG: 20, fatG: 12 } },
  { name: 'Greek Yogurt & Honey', calories: 190, proteinG: 16, carbsG: 19, fatG: 5, serving: '1 cup (180g)', category: 'Breakfast', source: 'estimate', per100g: { calories: 106, proteinG: 8.9, carbsG: 10.6, fatG: 2.8 } },
  { name: 'Nasi Goreng (Fried Rice)', calories: 520, proteinG: 16, carbsG: 68, fatG: 20, serving: '1 plate (300g)', category: 'Asian', source: 'estimate', per100g: { calories: 173, proteinG: 5.3, carbsG: 22.7, fatG: 6.7 } },
  { name: 'Ayam Bakar (Grilled Chicken)', calories: 290, proteinG: 34, carbsG: 8, fatG: 13, serving: '1 piece (180g)', category: 'Asian', source: 'estimate', per100g: { calories: 161, proteinG: 18.9, carbsG: 4.4, fatG: 7.2 } },
  { name: 'Soto Ayam (Chicken Soup)', calories: 310, proteinG: 24, carbsG: 28, fatG: 11, serving: '1 bowl (350ml)', category: 'Asian', source: 'estimate', per100g: { calories: 89, proteinG: 6.9, carbsG: 8, fatG: 3.1 } },
  { name: 'Gado-Gado', calories: 380, proteinG: 15, carbsG: 34, fatG: 21, serving: '1 plate (280g)', category: 'Asian', source: 'estimate', per100g: { calories: 136, proteinG: 5.4, carbsG: 12.1, fatG: 7.5 } },
  { name: 'Tempe Goreng (3 slices)', calories: 210, proteinG: 14, carbsG: 10, fatG: 13, serving: '100g', category: 'Asian', source: 'estimate', per100g: { calories: 210, proteinG: 14, carbsG: 10, fatG: 13 } },
  { name: 'Steamed White Rice', calories: 205, proteinG: 4, carbsG: 45, fatG: 0, serving: '1 cup (158g)', category: 'Staple', source: 'estimate', per100g: { calories: 130, proteinG: 2.7, carbsG: 28.2, fatG: 0.3 } },
  { name: 'Grilled Chicken Breast', calories: 248, proteinG: 46, carbsG: 0, fatG: 5, serving: '150g cooked', category: 'Protein', source: 'estimate', per100g: { calories: 165, proteinG: 31, carbsG: 0, fatG: 3.6 } },
  { name: 'Salmon Poke Bowl', calories: 540, proteinG: 34, carbsG: 56, fatG: 19, serving: '1 bowl (380g)', category: 'Lunch', source: 'estimate', per100g: { calories: 142, proteinG: 8.9, carbsG: 14.7, fatG: 5 } },
  { name: 'Caesar Salad with Chicken', calories: 390, proteinG: 32, carbsG: 18, fatG: 21, serving: '1 bowl (280g)', category: 'Lunch', source: 'estimate', per100g: { calories: 139, proteinG: 11.4, carbsG: 6.4, fatG: 7.5 } },
  { name: 'Beef Stir-Fry & Veggies', calories: 430, proteinG: 30, carbsG: 26, fatG: 22, serving: '1 serving (300g)', category: 'Dinner', source: 'estimate', per100g: { calories: 143, proteinG: 10, carbsG: 8.7, fatG: 7.3 } },
  { name: 'Banana (Medium)', calories: 105, proteinG: 1, carbsG: 27, fatG: 0, serving: '1 medium (118g)', category: 'Snack', source: 'estimate', per100g: { calories: 89, proteinG: 1.1, carbsG: 22.8, fatG: 0.3 } },
  { name: 'Almonds (Handful)', calories: 162, proteinG: 6, carbsG: 6, fatG: 14, serving: '28g', category: 'Snack', source: 'estimate', per100g: { calories: 579, proteinG: 21.2, carbsG: 21.6, fatG: 49.9 } },
  { name: 'Whey Protein Shake', calories: 130, proteinG: 25, carbsG: 4, fatG: 2, serving: '1 scoop (32g)', category: 'Snack', source: 'estimate' },
  { name: 'Iced Coffee Latte (Less Sugar)', calories: 140, proteinG: 6, carbsG: 15, fatG: 6, serving: '1 tall glass (350ml)', category: 'Drink', source: 'estimate' },
  { name: 'Matcha Latte', calories: 180, proteinG: 7, carbsG: 22, fatG: 7, serving: '1 cup (300ml)', category: 'Drink', source: 'estimate' },
];

// Standard Compendium of Physical Activities MET values
export const EXERCISE_CATALOG: ExercisePreset[] = [
  { name: 'Brisk Walking', met: 3.8 },
  { name: 'Running (Jogging)', met: 8.5 },
  { name: 'Cycling', met: 7.5 },
  { name: 'Strength Training', met: 5.0 },
  { name: 'Badminton', met: 5.5 },
  { name: 'Swimming', met: 7.0 },
  { name: 'Yoga / Stretching', met: 2.5 },
];

export function calculateExerciseCalories(met: number, weightKg: number, durationMin: number): number {
  const safeWeight = Math.max(30, weightKg || 70);
  const safeMin = Math.max(1, durationMin || 30);
  return Math.max(1, Math.round(met * safeWeight * (safeMin / 60)));
}

export const SCAN_SAMPLE_ITEMS: FoodPreset[] = [
  { name: 'Grilled Chicken & Quinoa Bowl', calories: 465, proteinG: 38, carbsG: 44, fatG: 14, serving: '1 bowl (350g)', category: 'Scanned', source: 'estimate', per100g: { calories: 133, proteinG: 10.9, carbsG: 12.6, fatG: 4 } },
  { name: 'Nasi Goreng Spesial', calories: 580, proteinG: 20, carbsG: 70, fatG: 24, serving: '1 plate (340g)', category: 'Scanned', source: 'estimate', per100g: { calories: 171, proteinG: 5.9, carbsG: 20.6, fatG: 7.1 } },
  { name: 'Iced Oat Milk Latte', calories: 155, proteinG: 4, carbsG: 20, fatG: 6, serving: '1 cup (350ml)', category: 'Scanned', source: 'estimate' },
];
