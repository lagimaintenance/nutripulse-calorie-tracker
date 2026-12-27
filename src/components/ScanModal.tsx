import React, { useRef, useState } from 'react';
import { Barcode, Camera, CheckCircle2, ImagePlus, Sparkles, ScanLine, Plus, Search } from 'lucide-react';
import { SCAN_SAMPLE_ITEMS } from '../data/foodCatalog';
import { FoodPreset, MealType } from '../types';
import { lookupBarcodeOpenFoodFacts } from '../utils/openFoodFacts';

interface ScanTabProps {
  onLogScannedFood: (food: FoodPreset, mealType: MealType) => Promise<void>;
}

export const ScanTab: React.FC<ScanTabProps> = ({ onLogScannedFood }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [detected, setDetected] = useState<FoodPreset | null>(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeError, setBarcodeError] = useState<string | null>(null);
  const [grams, setGrams] = useState<string>('100');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [loggedMsg, setLoggedMsg] = useState<string | null>(null);

  const runPreviewScan = (preset: FoodPreset, imageUrl?: string) => {
    if (imageUrl) setPreviewUrl(imageUrl);
    setDetected(null);
    setBarcodeError(null);
    setLoggedMsg(null);
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      setDetected(preset);
      setGrams('100');
    }, 550);
  };

  const handleBarcodeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    setScanning(true);
    setBarcodeError(null);
    setDetected(null);
    setLoggedMsg(null);
    try {
      const found = await lookupBarcodeOpenFoodFacts(code);
      if (!found) {
        setBarcodeError(`No product found for barcode "${code}". Try another barcode or log a custom food.`);
      } else {
        setDetected(found);
        setGrams('100');
      }
    } catch {
      setBarcodeError('Could not reach Open Food Facts right now. Please try again.');
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const randomPreset = SCAN_SAMPLE_ITEMS[Math.floor(Math.random() * SCAN_SAMPLE_ITEMS.length)];
    runPreviewScan(randomPreset, url);
  };

  const activeNutrition = (() => {
    if (!detected) return null;
    const g = Math.max(1, Number(grams) || 100);
    if (detected.per100g) {
      const factor = g / 100;
      return {
        ...detected,
        calories: Math.round(detected.per100g.calories * factor),
        proteinG: Math.round(detected.per100g.proteinG * factor),
        carbsG: Math.round(detected.per100g.carbsG * factor),
        fatG: Math.round(detected.per100g.fatG * factor),
        serving: `${g}g`,
      };
    }
    return detected;
  })();

  const handleLog = async () => {
    if (!activeNutrition) return;
    await onLogScannedFood(activeNutrition, mealType);
    setLoggedMsg(`Logged "${activeNutrition.name}" (${activeNutrition.calories} kcal) to ${mealType}.`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Live Barcode Lookup (Verified Open Food Facts) */}
      <form className="card" onSubmit={handleBarcodeLookup}>
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Barcode size={20} color="#0f766e" />
            Barcode Nutrition Lookup
          </span>
          <span className="badge" style={{ background: '#ccfbf1', color: '#0f766e' }}>
            Live Verified DB
          </span>
        </div>
        <p style={{ margin: '0 0 10px 0', fontSize: '0.84rem', color: '#64748b' }}>
          Enter any packaged food barcode (e.g. <code>3017620422003</code>) to fetch verified nutrition from Open Food Facts.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            className="input"
            placeholder="Enter barcode number..."
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={scanning}>
            <Search size={16} /> Lookup
          </button>
        </div>
        {barcodeError && (
          <div style={{ marginTop: 8, fontSize: '0.82rem', color: '#e11d48', fontWeight: 600 }}>
            {barcodeError}
          </div>
        )}
      </form>

      {/* Camera / AI Photo Scan Preview */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Camera size={20} color="#0f766e" />
            Photo Meal Scan
          </span>
          <span className="badge" style={{ background: '#fef3c7', color: '#92400e' }}>
            <Sparkles size={12} /> Coming Soon Preview
          </span>
        </div>

        <p style={{ margin: '0 0 14px 0', fontSize: '0.86rem', color: '#64748b' }}>
          In future updates, point your camera at any plated meal to estimate calories automatically. Try a photo or sample preset below.
        </p>

        <div
          style={{
            position: 'relative',
            borderRadius: 16,
            overflow: 'hidden',
            background: 'linear-gradient(145deg, #0f172a, #1e293b)',
            minHeight: 200,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            padding: 20,
            textAlign: 'center',
          }}
        >
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Meal preview"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.45,
              }}
            />
          )}

          <div
            style={{
              position: 'relative',
              zIndex: 2,
              border: '2px dashed rgba(45, 212, 191, 0.75)',
              borderRadius: 16,
              padding: '20px 18px',
              width: '100%',
              maxWidth: 340,
              background: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(4px)',
            }}
          >
            <ScanLine size={32} color="#2dd4bf" style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 4 }}>
              {scanning ? 'Looking up nutrition...' : 'Meal Photo Scanner Frame'}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 10 }}
              onClick={() => fileInputRef.current?.click()}
              disabled={scanning}
            >
              <ImagePlus size={16} />
              {previewUrl ? 'Choose Another Photo' : 'Take / Upload Meal Photo'}
            </button>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: 8, textTransform: 'uppercase' }}>
            Try Sample Scan Presets
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SCAN_SAMPLE_ITEMS.map((item) => (
              <button
                key={item.name}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => runPreviewScan(item)}
              >
                <Sparkles size={13} color="#0f766e" />
                {item.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeNutrition && (
        <div className="card" style={{ borderColor: '#99f6e4', background: '#f0fdfa' }}>
          <div className="card-title" style={{ marginBottom: 8 }}>
            <span>
              {activeNutrition.source === 'openfoodfacts' ? 'Verified Product Nutrition' : 'Estimated Nutrition (Preview)'}
            </span>
            <span className="badge" style={{ background: '#ccfbf1', color: '#0f766e' }}>
              {activeNutrition.calories} kcal
            </span>
          </div>
          <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{activeNutrition.name}</div>
          <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: 10 }}>{activeNutrition.serving}</div>

          {activeNutrition.per100g && (
            <div style={{ marginBottom: 12 }}>
              <label className="label">Portion Weight (grams)</label>
              <input
                className="input"
                type="number"
                min={1}
                max={3000}
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
              />
            </div>
          )}

          <div className="grid-3" style={{ marginBottom: 14 }}>
            <div style={{ background: 'white', padding: 10, borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Protein</div>
              <div style={{ fontWeight: 800, color: '#0f766e' }}>{activeNutrition.proteinG}g</div>
            </div>
            <div style={{ background: 'white', padding: 10, borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Carbs</div>
              <div style={{ fontWeight: 800, color: '#0284c7' }}>{activeNutrition.carbsG}g</div>
            </div>
            <div style={{ background: 'white', padding: 10, borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Fat</div>
              <div style={{ fontWeight: 800, color: '#d97706' }}>{activeNutrition.fatG}g</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ flex: 1, minWidth: 140 }}
              value={mealType}
              onChange={(e) => setMealType(e.target.value as MealType)}
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleLog}>
              <Plus size={16} /> Log to Daily Tracker
            </button>
          </div>

          {loggedMsg && (
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6, color: '#0f766e', fontSize: '0.85rem', fontWeight: 600 }}>
              <CheckCircle2 size={16} /> {loggedMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
