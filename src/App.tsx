import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Camera,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Flame,
  Globe,
  LogIn,
  LogOut,
  Plus,
  Search,
  Target,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  getStandaloneUrl,
  handleFirestoreError,
  isEmbeddedIframe,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import { calculateExerciseCalories, EXERCISE_CATALOG, FOOD_CATALOG } from './data/foodCatalog';
import {
  ExerciseLog,
  FoodLog,
  FoodPreset,
  MealType,
  UserProfile,
  WaterLog,
  WeightLog,
} from './types';
import {
  calculateBMI,
  DEFAULT_PROFILE,
  formatDisplayDate,
  getBMICategory,
  shiftDate,
  todayDateString,
} from './utils/nutrition';
import { searchOpenFoodFacts } from './utils/openFoodFacts';
import { CalorieRing } from './components/CalorieRing';
import { ScanTab } from './components/ScanModal';
import { BmiTab } from './components/BmiCalculator';

type Tab = 'today' | 'scan' | 'bmi' | 'insights';

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snacks',
};

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [showOpenBrowserLink, setShowOpenBrowserLink] = useState(false);

  const [tab, setTab] = useState<Tab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(todayDateString());

  const [profile, setProfile] = useState<Omit<UserProfile, 'ownerId' | 'updatedAt'>>(DEFAULT_PROFILE);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);

  // Food Modal + Portion Scaling + Live Open Food Facts Search
  const [foodModalMeal, setFoodModalMeal] = useState<MealType | null>(null);
  const [foodSearch, setFoodSearch] = useState('');
  const [offResults, setOffResults] = useState<FoodPreset[]>([]);
  const [offLoading, setOffLoading] = useState(false);
  const [offError, setOffError] = useState<string | null>(null);
  const [selectedFood, setSelectedFood] = useState<FoodPreset | null>(null);
  const [portionMode, setPortionMode] = useState<'multiplier' | 'grams'>('multiplier');
  const [servingMultiplier, setServingMultiplier] = useState<number>(1);
  const [portionGrams, setPortionGrams] = useState<string>('100');

  const [customFood, setCustomFood] = useState({
    name: '',
    calories: '',
    proteinG: '',
    carbsG: '',
    fatG: '',
    serving: '1 serving',
  });

  // Exercise Modal (MET-based)
  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);
  const [selectedMet, setSelectedMet] = useState<number>(3.8);
  const [customExercise, setCustomExercise] = useState({
    name: 'Brisk Walking',
    durationMin: '30',
    caloriesBurned: String(calculateExerciseCalories(3.8, DEFAULT_PROFILE.weightKg, 30)),
  });

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.hostname === '127.0.0.1') {
      url.hostname = 'localhost';
      window.location.replace(url.toString());
      return;
    }

    let unsubs: Unsubscribe[] = [];
    const clearListeners = () => {
      unsubs.forEach((u) => u());
      unsubs = [];
    };

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      clearListeners();
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setFoodLogs([]);
        setWaterLogs([]);
        setExerciseLogs([]);
        setWeightLogs([]);
        setProfile(DEFAULT_PROFILE);
        return;
      }

      setAuthNotice(null);
      setShowOpenBrowserLink(false);

      const profileRef = doc(db, 'userProfiles', currentUser.uid);
      unsubs.push(
        onSnapshot(
          profileRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as UserProfile;
              setProfile({
                heightCm: data.heightCm ?? DEFAULT_PROFILE.heightCm,
                weightKg: data.weightKg ?? DEFAULT_PROFILE.weightKg,
                targetWeightKg: data.targetWeightKg ?? DEFAULT_PROFILE.targetWeightKg,
                age: data.age ?? DEFAULT_PROFILE.age,
                sex: data.sex ?? DEFAULT_PROFILE.sex,
                activityLevel: data.activityLevel ?? DEFAULT_PROFILE.activityLevel,
                goalType: data.goalType ?? DEFAULT_PROFILE.goalType,
                dailyCalorieCap: data.dailyCalorieCap ?? DEFAULT_PROFILE.dailyCalorieCap,
                waterGoalMl: data.waterGoalMl ?? DEFAULT_PROFILE.waterGoalMl,
                proteinGoalG: data.proteinGoalG ?? DEFAULT_PROFILE.proteinGoalG,
                carbsGoalG: data.carbsGoalG ?? DEFAULT_PROFILE.carbsGoalG,
                fatGoalG: data.fatGoalG ?? DEFAULT_PROFILE.fatGoalG,
              });
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `userProfiles/${currentUser.uid}`)
        )
      );

      const qFood = query(collection(db, 'foodLogs'), where('ownerId', '==', currentUser.uid));
      unsubs.push(
        onSnapshot(
          qFood,
          (snap) => {
            const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FoodLog, 'id'>) }));
            items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            setFoodLogs(items);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'foodLogs')
        )
      );

      const qWater = query(collection(db, 'waterLogs'), where('ownerId', '==', currentUser.uid));
      unsubs.push(
        onSnapshot(
          qWater,
          (snap) => {
            const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WaterLog, 'id'>) }));
            setWaterLogs(items);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'waterLogs')
        )
      );

      const qEx = query(collection(db, 'exerciseLogs'), where('ownerId', '==', currentUser.uid));
      unsubs.push(
        onSnapshot(
          qEx,
          (snap) => {
            const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExerciseLog, 'id'>) }));
            items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            setExerciseLogs(items);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'exerciseLogs')
        )
      );

      const qWeight = query(collection(db, 'weightLogs'), where('ownerId', '==', currentUser.uid));
      unsubs.push(
        onSnapshot(
          qWeight,
          (snap) => {
            const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WeightLog, 'id'>) }));
            items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
            setWeightLogs(items);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'weightLogs')
        )
      );
    });

    return () => {
      clearListeners();
      unsubAuth();
    };
  }, []);

  const ensureSignedIn = async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    try {
      const signedIn = await signInWithGoogle();
      return signedIn;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        isEmbeddedIframe() ||
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setShowOpenBrowserLink(true);
        setAuthNotice('Sign-in popup was blocked or closed in this preview. Open the app in a full browser tab to sign in and save your logs.');
      } else {
        setAuthNotice('Please sign in with Google to save your diet logs.');
      }
      return null;
    }
  };

  const handleAddFood = async (food: FoodPreset, mealType: MealType) => {
    const u = await ensureSignedIn();
    if (!u) return;
    try {
      await addDoc(collection(db, 'foodLogs'), {
        ownerId: u.uid,
        date: selectedDate,
        mealType,
        name: food.name.slice(0, 120),
        calories: Math.max(0, Math.round(food.calories)),
        proteinG: Math.max(0, Math.round(food.proteinG)),
        carbsG: Math.max(0, Math.round(food.carbsG)),
        fatG: Math.max(0, Math.round(food.fatG)),
        serving: (food.serving || '1 serving').slice(0, 60),
        createdAt: new Date().toISOString(),
      });
      setFoodModalMeal(null);
      setSelectedFood(null);
      setFoodSearch('');
      setOffResults([]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'foodLogs');
    }
  };

  const handleSearchOnlineFoods = async () => {
    if (foodSearch.trim().length < 2) return;
    setOffLoading(true);
    setOffError(null);
    try {
      const results = await searchOpenFoodFacts(foodSearch);
      setOffResults(results);
      if (results.length === 0) {
        setOffError('No packaged foods found for that query. Try another term or log a custom food.');
      }
    } catch {
      setOffError('Could not reach Open Food Facts right now.');
    } finally {
      setOffLoading(false);
    }
  };

  const scaledSelectedFood = useMemo((): FoodPreset | null => {
    if (!selectedFood) return null;
    if (portionMode === 'grams' && selectedFood.per100g) {
      const g = Math.max(1, Number(portionGrams) || 100);
      const factor = g / 100;
      return {
        ...selectedFood,
        calories: Math.round(selectedFood.per100g.calories * factor),
        proteinG: Math.round(selectedFood.per100g.proteinG * factor),
        carbsG: Math.round(selectedFood.per100g.carbsG * factor),
        fatG: Math.round(selectedFood.per100g.fatG * factor),
        serving: `${g}g`,
      };
    }
    const mult = servingMultiplier;
    return {
      ...selectedFood,
      calories: Math.round(selectedFood.calories * mult),
      proteinG: Math.round(selectedFood.proteinG * mult),
      carbsG: Math.round(selectedFood.carbsG * mult),
      fatG: Math.round(selectedFood.fatG * mult),
      serving: mult === 1 ? selectedFood.serving : `${mult}× (${selectedFood.serving})`,
    };
  }, [selectedFood, portionMode, portionGrams, servingMultiplier]);

  const handleCustomFoodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodModalMeal || !customFood.name.trim() || !customFood.calories) return;
    await handleAddFood(
      {
        name: customFood.name.trim(),
        calories: Number(customFood.calories) || 0,
        proteinG: Number(customFood.proteinG) || 0,
        carbsG: Number(customFood.carbsG) || 0,
        fatG: Number(customFood.fatG) || 0,
        serving: customFood.serving.trim() || '1 serving',
        category: 'Custom',
      },
      foodModalMeal
    );
    setCustomFood({ name: '', calories: '', proteinG: '', carbsG: '', fatG: '', serving: '1 serving' });
  };

  const handleDeleteFood = async (id: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'foodLogs', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `foodLogs/${id}`);
    }
  };

  const handleAddWater = async (amountMl: number) => {
    const u = await ensureSignedIn();
    if (!u) return;
    try {
      await addDoc(collection(db, 'waterLogs'), {
        ownerId: u.uid,
        date: selectedDate,
        amountMl,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'waterLogs');
    }
  };

  const handleAddExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = await ensureSignedIn();
    if (!u || !customExercise.name.trim()) return;
    try {
      await addDoc(collection(db, 'exerciseLogs'), {
        ownerId: u.uid,
        date: selectedDate,
        name: customExercise.name.trim().slice(0, 120),
        durationMin: Math.max(1, Number(customExercise.durationMin) || 30),
        caloriesBurned: Math.max(1, Number(customExercise.caloriesBurned) || 100),
        createdAt: new Date().toISOString(),
      });
      setExerciseModalOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'exerciseLogs');
    }
  };

  const handleDeleteExercise = async (id: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'exerciseLogs', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `exerciseLogs/${id}`);
    }
  };

  const handleSaveProfile = async (next: Omit<UserProfile, 'ownerId' | 'updatedAt'>) => {
    const u = await ensureSignedIn();
    if (!u) return;
    try {
      await setDoc(doc(db, 'userProfiles', u.uid), {
        ...next,
        ownerId: u.uid,
        updatedAt: new Date().toISOString(),
      });
      setProfile(next);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userProfiles/${u.uid}`);
    }
  };

  const handleLogWeight = async (weightKg: number, bmi: number) => {
    const u = await ensureSignedIn();
    if (!u) return;
    try {
      await addDoc(collection(db, 'weightLogs'), {
        ownerId: u.uid,
        date: selectedDate,
        weightKg,
        bmi,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'weightLogs');
    }
  };

  // Daily aggregations
  const dayFoods = useMemo(() => foodLogs.filter((f) => f.date === selectedDate), [foodLogs, selectedDate]);
  const dayWaterMl = useMemo(
    () => waterLogs.filter((w) => w.date === selectedDate).reduce((sum, w) => sum + w.amountMl, 0),
    [waterLogs, selectedDate]
  );
  const dayExercises = useMemo(() => exerciseLogs.filter((e) => e.date === selectedDate), [exerciseLogs, selectedDate]);

  const consumed = dayFoods.reduce((s, f) => s + f.calories, 0);
  const burned = dayExercises.reduce((s, e) => s + e.caloriesBurned, 0);
  const proteinG = dayFoods.reduce((s, f) => s + (f.proteinG || 0), 0);
  const carbsG = dayFoods.reduce((s, f) => s + (f.carbsG || 0), 0);
  const fatG = dayFoods.reduce((s, f) => s + (f.fatG || 0), 0);

  const currentBmi = calculateBMI(profile.weightKg, profile.heightCm);
  const bmiCat = getBMICategory(currentBmi);

  // 7-day trend for Insights
  const last7Days = useMemo(() => {
    const days: { date: string; label: string; calories: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = shiftDate(todayDateString(), -i);
      const total = foodLogs.filter((f) => f.date === d).reduce((s, f) => s + f.calories, 0);
      const [y, m, day] = d.split('-').map(Number);
      const label = new Date(y, m - 1, day).toLocaleDateString('en-US', { weekday: 'short' });
      days.push({ date: d, label, calories: total });
    }
    return days;
  }, [foodLogs]);

  const filteredCatalog = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    if (!q) return FOOD_CATALOG;
    return FOOD_CATALOG.filter(
      (f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
    );
  }, [foodSearch]);

  const combinedResults = useMemo(() => {
    return [...offResults, ...filteredCatalog];
  }, [offResults, filteredCatalog]);

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand">
            <div className="brand-icon">
              <Flame size={20} />
            </div>
            <span>NutriPulse</span>
          </div>

          <nav className="desktop-nav">
            <button className={`nav-pill ${tab === 'today' ? 'active' : ''}`} onClick={() => setTab('today')}>
              <Utensils size={16} /> Today
            </button>
            <button className={`nav-pill ${tab === 'scan' ? 'active' : ''}`} onClick={() => setTab('scan')}>
              <Camera size={16} /> Scan
            </button>
            <button className={`nav-pill ${tab === 'bmi' ? 'active' : ''}`} onClick={() => setTab('bmi')}>
              <Target size={16} /> BMI & Cap
            </button>
            <button className={`nav-pill ${tab === 'insights' ? 'active' : ''}`} onClick={() => setTab('insights')}>
              <BarChart3 size={16} /> Insights
            </button>
          </nav>

          <div>
            {authReady && user ? (
              <button className="btn btn-secondary btn-sm" onClick={() => signOutUser()} title={user.email || 'Account'}>
                <LogOut size={14} /> Sign out
              </button>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => ensureSignedIn()}>
                <LogIn size={14} /> Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {authNotice && (
          <div className="alert-banner" style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
            <span>{authNotice}</span>
            {showOpenBrowserLink && (
              <a
                href={getStandaloneUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
                style={{ textDecoration: 'none', flexShrink: 0 }}
              >
                Open in Browser to Sign In
              </a>
            )}
          </div>
        )}

        {tab === 'today' && (
          <>
            {/* Date Switcher & BMI Pill */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}>
                  <ChevronLeft size={16} />
                </button>
                <span style={{ fontWeight: 700, fontSize: '0.98rem', minWidth: 105, textAlign: 'center' }}>
                  {formatDisplayDate(selectedDate)}
                </span>
                <button className="btn btn-secondary btn-sm" onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}>
                  <ChevronRight size={16} />
                </button>
              </div>

              <button
                className={`badge ${bmiCat.badgeBg}`}
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={() => setTab('bmi')}
              >
                BMI {currentBmi} · {bmiCat.label}
              </button>
            </div>

            {/* Daily Calorie Ring Card */}
            <div className="card">
              <div className="card-title">
                <span>Daily Calories</span>
                <button className="btn btn-ghost btn-sm" onClick={() => setTab('scan')}>
                  <Camera size={15} color="#0f766e" /> Scan Meal
                </button>
              </div>

              <CalorieRing consumed={consumed} burned={burned} cap={profile.dailyCalorieCap} />

              {/* Macro Progress Bars */}
              <div className="grid-3" style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #f1f5f9' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>
                    <span>Protein</span>
                    <span>{proteinG}/{profile.proteinGoalG}g</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (proteinG / Math.max(1, profile.proteinGoalG)) * 100)}%`,
                        background: '#0f766e',
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>
                    <span>Carbs</span>
                    <span>{carbsG}/{profile.carbsGoalG}g</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (carbsG / Math.max(1, profile.carbsGoalG)) * 100)}%`,
                        background: '#0284c7',
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 600, marginBottom: 4 }}>
                    <span>Fat</span>
                    <span>{fatG}/{profile.fatGoalG}g</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (fatG / Math.max(1, profile.fatGoalG)) * 100)}%`,
                        background: '#f59e0b',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Water & Exercise Row */}
            <div className="grid-2">
              <div className="card">
                <div className="card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Droplets size={18} color="#0284c7" /> Hydration
                  </span>
                  <span style={{ fontSize: '0.84rem', color: '#0284c7', fontWeight: 700 }}>
                    {dayWaterMl} / {profile.waterGoalMl} ml
                  </span>
                </div>
                <div className="progress-track" style={{ marginBottom: 12 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.min(100, (dayWaterMl / Math.max(1, profile.waterGoalMl)) * 100)}%`,
                      background: '#0284c7',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => handleAddWater(250)}>
                    +250 ml
                  </button>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => handleAddWater(500)}>
                    +500 ml
                  </button>
                </div>
              </div>

              <div className="card">
                <div className="card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Dumbbell size={18} color="#0f766e" /> Activity
                  </span>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setCustomExercise((prev) => ({
                        ...prev,
                        caloriesBurned: String(calculateExerciseCalories(selectedMet, profile.weightKg, Number(prev.durationMin) || 30)),
                      }));
                      setExerciseModalOpen(true);
                    }}
                  >
                    <Plus size={14} /> Log
                  </button>
                </div>
                {dayExercises.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.83rem', color: '#64748b' }}>
                    No workouts logged today. Uses MET × your weight ({profile.weightKg} kg) for accurate burn.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {dayExercises.map((ex) => (
                      <div key={ex.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', padding: '6px 10px', background: '#f8faf9', borderRadius: 10 }}>
                        <div>
                          <strong>{ex.name}</strong> · <span style={{ color: '#64748b' }}>{ex.durationMin} min</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ color: '#0284c7', fontWeight: 700 }}>-{ex.caloriesBurned} kcal</span>
                          <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteExercise(ex.id)}>
                            <Trash2 size={14} color="#94a3b8" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Meal Sections */}
            {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((meal) => {
              const items = dayFoods.filter((f) => f.mealType === meal);
              const mealTotal = items.reduce((s, f) => s + f.calories, 0);
              return (
                <div key={meal} className="card">
                  <div className="card-title">
                    <span>
                      {MEAL_LABELS[meal]}{' '}
                      <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
                        ({mealTotal} kcal)
                      </span>
                    </span>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setFoodModalMeal(meal);
                        setSelectedFood(null);
                        setOffResults([]);
                        setOffError(null);
                      }}
                    >
                      <Plus size={14} /> Add
                    </button>
                  </div>
                  {items.length === 0 ? (
                    <div style={{ fontSize: '0.83rem', color: '#94a3b8' }}>No items logged yet.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {items.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '10px 12px',
                            background: '#f8faf9',
                            borderRadius: 12,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{item.name}</div>
                            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                              {item.serving} · P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontWeight: 800, color: '#0f172a' }}>{item.calories} kcal</span>
                            <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteFood(item.id)}>
                              <Trash2 size={15} color="#94a3b8" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {tab === 'scan' && <ScanTab onLogScannedFood={handleAddFood} />}

        {tab === 'bmi' && (
          <BmiTab
            profile={profile}
            weightLogs={weightLogs}
            onSaveProfile={handleSaveProfile}
            onLogWeight={handleLogWeight}
          />
        )}

        {tab === 'insights' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Activity size={20} color="#0f766e" />
                  7-Day Calorie Intake vs. Cap
                </span>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Cap: {profile.dailyCalorieCap} kcal</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, height: 180, paddingTop: 18 }}>
                {last7Days.map((d) => {
                  const maxVal = Math.max(profile.dailyCalorieCap * 1.15, ...last7Days.map((x) => x.calories), 1);
                  const hPct = Math.round((d.calories / maxVal) * 100);
                  const over = d.calories > profile.dailyCalorieCap;
                  return (
                    <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>
                        {d.calories > 0 ? d.calories : ''}
                      </span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: 36,
                          height: `${Math.max(4, hPct)}%`,
                          borderRadius: '8px 8px 4px 4px',
                          background: d.calories === 0 ? '#e2e8f0' : over ? '#e11d48' : '#0f766e',
                          transition: 'height 0.3s ease',
                        }}
                      />
                      <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>{d.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <div className="card-title">Goal Progress Summary</div>
              <div className="grid-3">
                <div style={{ background: '#f8faf9', padding: 12, borderRadius: 12 }}>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>Current Weight</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{profile.weightKg} kg</div>
                </div>
                <div style={{ background: '#f8faf9', padding: 12, borderRadius: 12 }}>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>Target Weight</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f766e' }}>{profile.targetWeightKg} kg</div>
                </div>
                <div style={{ background: '#f8faf9', padding: 12, borderRadius: 12 }}>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>To Go</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                    {Math.abs(Number((profile.weightKg - profile.targetWeightKg).toFixed(1)))} kg
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav">
        <button className={`bottom-nav-item ${tab === 'today' ? 'active' : ''}`} onClick={() => setTab('today')}>
          <Utensils size={20} />
          <span>Today</span>
        </button>
        <button className={`bottom-nav-item ${tab === 'scan' ? 'active' : ''}`} onClick={() => setTab('scan')}>
          <Camera size={20} />
          <span>Scan</span>
        </button>
        <button className={`bottom-nav-item ${tab === 'bmi' ? 'active' : ''}`} onClick={() => setTab('bmi')}>
          <Target size={20} />
          <span>BMI & Cap</span>
        </button>
        <button className={`bottom-nav-item ${tab === 'insights' ? 'active' : ''}`} onClick={() => setTab('insights')}>
          <BarChart3 size={20} />
          <span>Insights</span>
        </button>
      </nav>

      {/* Add Food Modal */}
      {foodModalMeal && (
        <div className="modal-backdrop" onClick={() => setFoodModalMeal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="card-title">
              <span>Add to {MEAL_LABELS[foodModalMeal]}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setFoodModalMeal(null)}>
                <X size={18} />
              </button>
            </div>

            {selectedFood && scaledSelectedFood ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => setSelectedFood(null)}
                >
                  ← Back to search
                </button>

                <div style={{ padding: 14, borderRadius: 14, background: '#f0fdfa', border: '1px solid #99f6e4' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '1rem' }}>{scaledSelectedFood.name}</strong>
                    <span className="badge" style={{ background: selectedFood.source === 'openfoodfacts' ? '#ccfbf1' : '#fef3c7', color: selectedFood.source === 'openfoodfacts' ? '#0f766e' : '#92400e' }}>
                      {selectedFood.source === 'openfoodfacts' ? 'Verified DB' : 'Estimate'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: 4 }}>
                    Serving: {scaledSelectedFood.serving}
                  </div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f766e', marginTop: 8 }}>
                    {scaledSelectedFood.calories} kcal
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 4 }}>
                    Protein {scaledSelectedFood.proteinG}g · Carbs {scaledSelectedFood.carbsG}g · Fat {scaledSelectedFood.fatG}g
                  </div>
                </div>

                {/* Portion Scaling Controls */}
                <div>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${portionMode === 'multiplier' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setPortionMode('multiplier')}
                    >
                      By Serving (×)
                    </button>
                    {selectedFood.per100g && (
                      <button
                        type="button"
                        className={`btn btn-sm ${portionMode === 'grams' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setPortionMode('grams')}
                      >
                        By Weight (g)
                      </button>
                    )}
                  </div>

                  {portionMode === 'multiplier' ? (
                    <div style={{ display: 'flex', gap: 8 }}>
                      {[0.5, 1, 1.5, 2].map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={`btn btn-sm ${servingMultiplier === m ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ flex: 1 }}
                          onClick={() => setServingMultiplier(m)}
                        >
                          {m}×
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div>
                      <label className="label">Weight (grams)</label>
                      <input
                        className="input"
                        type="number"
                        min={1}
                        max={3000}
                        value={portionGrams}
                        onChange={(e) => setPortionGrams(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleAddFood(scaledSelectedFood, foodModalMeal)}
                >
                  <Plus size={16} /> Log {scaledSelectedFood.calories} kcal to {MEAL_LABELS[foodModalMeal]}
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 12 }} />
                    <input
                      className="input"
                      style={{ paddingLeft: 36 }}
                      placeholder="Search foods or packaged brands..."
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSearchOnlineFoods();
                        }
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleSearchOnlineFoods}
                    disabled={offLoading || foodSearch.trim().length < 2}
                    title="Search Open Food Facts verified nutrition database"
                  >
                    <Globe size={15} /> {offLoading ? '...' : 'Verified DB'}
                  </button>
                </div>

                {offError && (
                  <div style={{ fontSize: '0.8rem', color: '#e11d48', marginBottom: 8 }}>{offError}</div>
                )}

                <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                  {combinedResults.map((food, idx) => (
                    <button
                      key={`${food.name}-${idx}`}
                      type="button"
                      onClick={() => {
                        setSelectedFood(food);
                        setPortionMode(food.source === 'openfoodfacts' && food.per100g ? 'grams' : 'multiplier');
                        setServingMultiplier(1);
                        setPortionGrams('100');
                      }}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: '1px solid #e2e8f0',
                        background: food.source === 'openfoodfacts' ? '#f0fdfa' : '#ffffff',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>
                          {food.name}{' '}
                          {food.source === 'openfoodfacts' && (
                            <span style={{ fontSize: '0.7rem', color: '#0f766e', fontWeight: 700 }}>· Verified</span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {food.serving} · P {food.proteinG}g · C {food.carbsG}g · F {food.fatG}g
                        </div>
                      </div>
                      <span style={{ fontWeight: 800, color: '#0f766e', fontSize: '0.86rem', flexShrink: 0 }}>
                        {food.calories} kcal
                      </span>
                    </button>
                  ))}
                </div>

                <form onSubmit={handleCustomFoodSubmit} style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 10 }}>Or Log Custom Food</div>
                  <div className="grid-2" style={{ marginBottom: 10 }}>
                    <input
                      className="input"
                      placeholder="Food name"
                      required
                      value={customFood.name}
                      onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })}
                    />
                    <input
                      className="input"
                      type="number"
                      placeholder="Calories (kcal)"
                      required
                      min={0}
                      value={customFood.calories}
                      onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })}
                    />
                  </div>
                  <div className="grid-3" style={{ marginBottom: 12 }}>
                    <input
                      className="input"
                      type="number"
                      placeholder="Protein (g)"
                      min={0}
                      value={customFood.proteinG}
                      onChange={(e) => setCustomFood({ ...customFood, proteinG: e.target.value })}
                    />
                    <input
                      className="input"
                      type="number"
                      placeholder="Carbs (g)"
                      min={0}
                      value={customFood.carbsG}
                      onChange={(e) => setCustomFood({ ...customFood, carbsG: e.target.value })}
                    />
                    <input
                      className="input"
                      type="number"
                      placeholder="Fat (g)"
                      min={0}
                      value={customFood.fatG}
                      onChange={(e) => setCustomFood({ ...customFood, fatG: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                    Add Custom Food
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Exercise Modal (Weight-based MET) */}
      {exerciseModalOpen && (
        <div className="modal-backdrop" onClick={() => setExerciseModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="card-title">
              <span>Log Activity (MET · {profile.weightKg} kg)</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setExerciseModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
              {EXERCISE_CATALOG.map((ex) => (
                <button
                  key={ex.name}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const dur = Number(customExercise.durationMin) || 30;
                    setSelectedMet(ex.met);
                    setCustomExercise({
                      name: ex.name,
                      durationMin: String(dur),
                      caloriesBurned: String(calculateExerciseCalories(ex.met, profile.weightKg, dur)),
                    });
                  }}
                >
                  {ex.name} ({ex.met} MET)
                </button>
              ))}
            </div>
            <form onSubmit={handleAddExercise} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label className="label">Activity Name</label>
                <input
                  className="input"
                  required
                  value={customExercise.name}
                  onChange={(e) => setCustomExercise({ ...customExercise, name: e.target.value })}
                />
              </div>
              <div className="grid-2">
                <div>
                  <label className="label">Duration (min)</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    required
                    value={customExercise.durationMin}
                    onChange={(e) => {
                      const durStr = e.target.value;
                      const dur = Number(durStr) || 0;
                      setCustomExercise({
                        ...customExercise,
                        durationMin: durStr,
                        caloriesBurned: dur > 0 ? String(calculateExerciseCalories(selectedMet, profile.weightKg, dur)) : '',
                      });
                    }}
                  />
                </div>
                <div>
                  <label className="label">Calories Burned (kcal)</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    required
                    value={customExercise.caloriesBurned}
                    onChange={(e) => setCustomExercise({ ...customExercise, caloriesBurned: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: 6 }}>
                Save Activity
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
