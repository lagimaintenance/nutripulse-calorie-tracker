import { FoodPreset } from '../types';

interface OffProduct {
  product_name?: string;
  brands?: string;
  serving_size?: string;
  nutriments?: {
    'energy-kcal_100g'?: number;
    'energy-kcal_serving'?: number;
    proteins_100g?: number;
    proteins_serving?: number;
    carbohydrates_100g?: number;
    carbohydrates_serving?: number;
    fat_100g?: number;
    fat_serving?: number;
  };
}

function mapOffProduct(p: OffProduct): FoodPreset | null {
  const name = (p.product_name || '').trim();
  if (!name) return null;
  const n = p.nutriments || {};
  const kcal100 = Number(n['energy-kcal_100g']);
  const kcalServing = Number(n['energy-kcal_serving']);

  if (!Number.isFinite(kcal100) && !Number.isFinite(kcalServing)) return null;

  const hasPer100g = Number.isFinite(kcal100) && kcal100 >= 0;
  const baseKcal = Number.isFinite(kcalServing) && kcalServing > 0 ? kcalServing : kcal100;
  const baseProtein = Number(
    Number.isFinite(n.proteins_serving) && n.proteins_serving! > 0
      ? n.proteins_serving
      : n.proteins_100g || 0
  );
  const baseCarbs = Number(
    Number.isFinite(n.carbohydrates_serving) && n.carbohydrates_serving! > 0
      ? n.carbohydrates_serving
      : n.carbohydrates_100g || 0
  );
  const baseFat = Number(
    Number.isFinite(n.fat_serving) && n.fat_serving! > 0
      ? n.fat_serving
      : n.fat_100g || 0
  );

  const label = p.brands ? `${name} (${p.brands.split(',')[0].trim()})` : name;
  const serving =
    Number.isFinite(kcalServing) && kcalServing > 0 && p.serving_size
      ? p.serving_size
      : '100g';

  return {
    name: label.slice(0, 120),
    calories: Math.round(baseKcal),
    proteinG: Math.round(baseProtein),
    carbsG: Math.round(baseCarbs),
    fatG: Math.round(baseFat),
    serving: serving.slice(0, 60),
    category: 'Verified DB',
    source: 'openfoodfacts',
    per100g: hasPer100g
      ? {
          calories: Math.round(kcal100),
          proteinG: Number((n.proteins_100g || 0).toFixed(1)),
          carbsG: Number((n.carbohydrates_100g || 0).toFixed(1)),
          fatG: Number((n.fat_100g || 0).toFixed(1)),
        }
      : undefined,
  };
}

export async function searchOpenFoodFacts(query: string): Promise<FoodPreset[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    q
  )}&search_simple=1&action=process&json=1&page_size=12&fields=product_name,brands,serving_size,nutriments`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to reach Open Food Facts');
  const data = (await res.json()) as { products?: OffProduct[] };
  return (data.products || []).map(mapOffProduct).filter((x): x is FoodPreset => x !== null);
}

export async function lookupBarcodeOpenFoodFacts(barcode: string): Promise<FoodPreset | null> {
  const code = barcode.replace(/\D/g, '');
  if (!code) return null;
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
    code
  )}.json?fields=product_name,brands,serving_size,nutriments`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { status?: number; product?: OffProduct };
  if (data.status !== 1 || !data.product) return null;
  return mapOffProduct(data.product);
}
