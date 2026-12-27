import React, { useState } from 'react';
import { Scale, Target, Flame, CheckCircle2 } from 'lucide-react';
import { ActivityLevel, GoalType, Sex, UserProfile, WeightLog } from '../types';
import { calculateBMI, calculateRecommendedCap, getBMICategory } from '../utils/nutrition';

interface BmiTabProps {
  profile: Omit<UserProfile, 'ownerId' | 'updatedAt'>;
  weightLogs: WeightLog[];
  onSaveProfile: (next: Omit<UserProfile, 'ownerId' | 'updatedAt'>) => Promise<void>;
  onLogWeight: (weightKg: number, bmi: number) => Promise<void>;
}

export const BmiTab: React.FC<BmiTabProps> = ({
  profile,
  weightLogs,
  onSaveProfile,
  onLogWeight,
}) => {
  const [form, setForm] = useState(profile);
  const [manualCap, setManualCap] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [checkInWeight, setCheckInWeight] = useState(String(profile.weightKg));

  const currentBmi = calculateBMI(form.weightKg, form.heightCm);
  const targetBmi = calculateBMI(form.targetWeightKg, form.heightCm);
  const currentCat = getBMICategory(currentBmi);
  const targetCat = getBMICategory(targetBmi);

  const recommended = calculateRecommendedCap({
    weightKg: form.weightKg,
    heightCm: form.heightCm,
    age: form.age,
    sex: form.sex,
    activityLevel: form.activityLevel,
    goalType: form.goalType,
  });

  const applyRecommended = (nextForm: typeof form) => {
    const rec = calculateRecommendedCap({
      weightKg: nextForm.weightKg,
      heightCm: nextForm.heightCm,
      age: nextForm.age,
      sex: nextForm.sex,
      activityLevel: nextForm.activityLevel,
      goalType: nextForm.goalType,
    });
    return {
      ...nextForm,
      dailyCalorieCap: rec.calorieCap,
      proteinGoalG: rec.proteinGoalG,
      carbsGoalG: rec.carbsGoalG,
      fatGoalG: rec.fatGoalG,
    };
  };

  const updateField = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) => {
    const updated = { ...form, [key]: val };
    setForm(manualCap ? updated : applyRecommended(updated));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    try {
      await onSaveProfile(form);
      setSavedNotice('BMI target and daily calorie cap saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleWeightCheckIn = async () => {
    const w = Number(checkInWeight);
    if (!w || w < 25 || w > 350) return;
    const bmi = calculateBMI(w, form.heightCm);
    await onLogWeight(w, bmi);
    const updated = applyRecommended({ ...form, weightKg: w });
    setForm(updated);
    await onSaveProfile(updated);
    setSavedNotice(`Logged ${w} kg (BMI ${bmi}) and updated targets.`);
  };

  // BMI bar position (15 to 40)
  const bmiPct = Math.max(0, Math.min(100, ((currentBmi - 15) / 25) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* BMI Summary Card */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Target size={20} color="#0f766e" />
            BMI & Calorie Cap Overview
          </span>
          <span className={`badge ${currentCat.badgeBg}`}>{currentCat.label}</span>
        </div>

        <div className="grid-3" style={{ marginBottom: 14 }}>
          <div style={{ background: '#f8faf9', padding: 12, borderRadius: 12 }}>
            <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>Current BMI</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>{currentBmi}</div>
          </div>
          <div style={{ background: '#f8faf9', padding: 12, borderRadius: 12 }}>
            <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>Target BMI</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f766e' }}>{targetBmi}</div>
            <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{targetCat.label}</div>
          </div>
          <div style={{ background: '#f0fdfa', padding: 12, borderRadius: 12 }}>
            <div style={{ fontSize: '0.74rem', color: '#0f766e', fontWeight: 600 }}>Daily Cap</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f766e' }}>{form.dailyCalorieCap}</div>
            <div style={{ fontSize: '0.7rem', color: '#0f766e' }}>kcal / day</div>
          </div>
        </div>

        {/* Visual BMI Scale */}
        <div style={{ marginBottom: 6 }}>
          <div style={{ position: 'relative', height: 10, borderRadius: 999, background: 'linear-gradient(90deg, #38bdf8 0%, #10b981 28%, #f59e0b 55%, #e11d48 85%)' }}>
            <div
              style={{
                position: 'absolute',
                top: -3,
                left: `calc(${bmiPct}% - 8px)`,
                width: 16,
                height: 16,
                borderRadius: '50%',
                background: '#0f172a',
                border: '2px solid white',
                boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b', marginTop: 4 }}>
            <span>15</span>
            <span>18.5 Healthy</span>
            <span>25 Over</span>
            <span>30+</span>
            <span>40</span>
          </div>
        </div>
      </div>

      {/* Body Metrics & Goal Form */}
      <form className="card" onSubmit={handleSave}>
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={20} color="#0f766e" />
            Configure BMI Target & Calorie Cap
          </span>
        </div>

        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div>
            <label className="label">Height (cm)</label>
            <input
              className="input"
              type="number"
              min={100}
              max={250}
              value={form.heightCm}
              onChange={(e) => updateField('heightCm', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Current Weight (kg)</label>
            <input
              className="input"
              type="number"
              step="0.1"
              min={25}
              max={350}
              value={form.weightKg}
              onChange={(e) => updateField('weightKg', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Target Weight (kg)</label>
            <input
              className="input"
              type="number"
              step="0.1"
              min={25}
              max={350}
              value={form.targetWeightKg}
              onChange={(e) => updateField('targetWeightKg', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Age</label>
            <input
              className="input"
              type="number"
              min={13}
              max={100}
              value={form.age}
              onChange={(e) => updateField('age', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Sex</label>
            <select
              className="select"
              value={form.sex}
              onChange={(e) => updateField('sex', e.target.value as Sex)}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
          <div>
            <label className="label">Activity Level</label>
            <select
              className="select"
              value={form.activityLevel}
              onChange={(e) => updateField('activityLevel', e.target.value as ActivityLevel)}
            >
              <option value="sedentary">Sedentary (desk job)</option>
              <option value="light">Light (1–3 days/wk)</option>
              <option value="moderate">Moderate (3–5 days/wk)</option>
              <option value="active">Active (6–7 days/wk)</option>
              <option value="very_active">Very Active (athlete)</option>
            </select>
          </div>
          <div>
            <label className="label">Goal</label>
            <select
              className="select"
              value={form.goalType}
              onChange={(e) => updateField('goalType', e.target.value as GoalType)}
            >
              <option value="lose">Lose Weight (-450 kcal/day)</option>
              <option value="maintain">Maintain Weight</option>
              <option value="gain">Gain Muscle (+350 kcal/day)</option>
            </select>
          </div>
          <div>
            <label className="label">Daily Calorie Cap (kcal)</label>
            <input
              className="input"
              type="number"
              min={1000}
              max={6000}
              value={form.dailyCalorieCap}
              onChange={(e) => {
                setManualCap(true);
                setForm({ ...form, dailyCalorieCap: Number(e.target.value) });
              }}
            />
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 14, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span>Estimated BMR: <strong>{recommended.bmr} kcal</strong> · TDEE: <strong>{recommended.tdee} kcal</strong></span>
          {manualCap && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setManualCap(false);
                setForm(applyRecommended(form));
              }}
            >
              Reset to Recommended ({recommended.calorieCap} kcal)
            </button>
          )}
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
          {saving ? 'Saving...' : 'Save BMI Target & Calorie Cap'}
        </button>

        {savedNotice && (
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6, color: '#0f766e', fontSize: '0.85rem', fontWeight: 600 }}>
            <CheckCircle2 size={16} /> {savedNotice}
          </div>
        )}
      </form>

      {/* Weight Check-in */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Scale size={20} color="#0f766e" />
            Quick Weight Check-In
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            className="input"
            type="number"
            step="0.1"
            value={checkInWeight}
            onChange={(e) => setCheckInWeight(e.target.value)}
            placeholder="Weight in kg"
          />
          <button type="button" className="btn btn-secondary" onClick={handleWeightCheckIn}>
            Log Weight
          </button>
        </div>
        {weightLogs.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {weightLogs.slice(0, 5).map((w) => (
              <div key={w.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', padding: '6px 10px', background: '#f8faf9', borderRadius: 10 }}>
                <span style={{ color: '#64748b' }}>{w.date}</span>
                <span><strong>{w.weightKg} kg</strong> · BMI {w.bmi}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
