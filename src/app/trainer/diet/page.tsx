'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { getGoalLabel, getWhatsAppLink, cn } from '@/utils/helpers';
import { Users, Utensils, Flame, Zap, Target, Send, Plus, Minus, Trash2, CheckCircle, Loader2, Download, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Member {
  id: string;
  full_name: string;
  phone: string;
  goal: string;
  current_weight_kg: number | null;
}

interface MealItem {
  id: string;
  name: string;
  calories: number;
}

interface Meal {
  id: string;
  meal_type: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
  items: MealItem[];
}

const MEAL_TYPES: Array<'Breakfast' | 'Lunch' | 'Snack' | 'Dinner'> = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

const templates = {
  fat_loss_veg: {
    name: 'Fat Loss (Veg)',
    goal: 'fat_loss',
    total_calories: 1500,
    protein_g: 110,
    carbs_g: 140,
    fat_g: 50,
    meals: [
      { meal_type: 'Breakfast', items: [{ name: '2 egg whites + 1 whole egg', calories: 180 }, { name: '1 slice brown bread', calories: 80 }, { name: 'Green tea', calories: 0 }] },
      { meal_type: 'Lunch', items: [{ name: '100g tofu/soya chunks', calories: 150 }, { name: '100g brown rice', calories: 110 }, { name: '1 bowl stir-fried vegetables', calories: 80 }, { name: 'Salad with lemon', calories: 30 }] },
      { meal_type: 'Snack', items: [{ name: '1 cup Greek yogurt', calories: 100 }, { name: '1 tsp chia seeds', calories: 60 }] },
      { meal_type: 'Dinner', items: [{ name: '100g paneer (grilled)', calories: 260 }, { name: '1 roti', calories: 80 }, { name: '1 bowl sautéed greens', calories: 60 }, { name: 'Clear soup', calories: 40 }] },
    ],
  },
  muscle_gain_nonveg: {
    name: 'Muscle Gain (Non-Veg)',
    goal: 'muscle_gain',
    total_calories: 2800,
    protein_g: 180,
    carbs_g: 300,
    fat_g: 75,
    meals: [
      { meal_type: 'Breakfast', items: [{ name: '4 egg whites + 2 whole eggs', calories: 340 }, { name: '2 slices brown bread', calories: 160 }, { name: '1 banana', calories: 100 }, { name: '1 glass milk (200ml)', calories: 120 }] },
      { meal_type: 'Lunch', items: [{ name: '150g chicken breast', calories: 250 }, { name: '200g brown rice', calories: 220 }, { name: '1 bowl mixed vegetables', calories: 80 }, { name: '1 bowl dal', calories: 120 }, { name: 'Salad', calories: 30 }] },
      { meal_type: 'Snack', items: [{ name: '1 scoop whey protein', calories: 120 }, { name: '1 apple', calories: 80 }, { name: '10 almonds', calories: 70 }] },
      { meal_type: 'Dinner', items: [{ name: '150g fish', calories: 200 }, { name: '2 rotis', calories: 160 }, { name: '1 bowl sabzi', calories: 80 }, { name: '1 bowl curd', calories: 100 }] },
      { meal_type: 'Pre-bed', items: [{ name: '1 glass milk with casein', calories: 150 }] },
    ],
  },
  maintenance_mixed: {
    name: 'Maintenance (Mixed)',
    goal: 'fitness',
    total_calories: 2200,
    protein_g: 130,
    carbs_g: 250,
    fat_g: 70,
    meals: [
      { meal_type: 'Breakfast', items: [{ name: '3 egg whites + 1 whole egg', calories: 220 }, { name: '2 rotis', calories: 160 }, { name: '1 glass milk', calories: 120 }, { name: '1 fruit', calories: 80 }] },
      { meal_type: 'Lunch', items: [{ name: '100g chicken/150g dal', calories: 180 }, { name: '150g rice', calories: 165 }, { name: '1 bowl vegetables', calories: 80 }, { name: '1 bowl curd', calories: 100 }, { name: 'Salad', calories: 30 }] },
      { meal_type: 'Snack', items: [{ name: '1 protein shake', calories: 120 }, { name: '1 banana', calories: 100 }, { name: '5 walnuts', calories: 90 }] },
      { meal_type: 'Dinner', items: [{ name: '100g fish/paneer', calories: 180 }, { name: '2 rotis', calories: 160 }, { name: '1 bowl sabzi', calories: 80 }, { name: '1 bowl dal', calories: 120 }] },
    ],
  },
};

export default function TrainerDietPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const supabase = createClient();
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [meals, setMeals] = useState<Meal[]>(MEAL_TYPES.map((type, i) => ({ id: `meal-${i}`, meal_type: type, items: [] })));
  const [totalCalories, setTotalCalories] = useState(1800);
  const [protein, setProtein] = useState(120);
  const [carbs, setCarbs] = useState(180);
  const [fat, setFat] = useState(55);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (user) {
      fetchMembers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchMembers = async () => {
    const { data } = await supabase
      .from('users')
      .select('id, full_name, phone, goal, current_weight_kg')
      .eq('assigned_trainer_id', user!.id)
      .eq('role', 'member')
      .order('full_name');
    
    if (data) setMembers(data);
    setLoading(false);
  };

  const handleMemberSelect = (member: Member) => {
    setSelectedMember(member);
    // Load template based on goal
    const templateKey = member.goal === 'fat_loss' ? 'fat_loss_veg' : 
                        member.goal === 'muscle_gain' ? 'muscle_gain_nonveg' : 'maintenance_mixed';
    const template = templates[templateKey as keyof typeof templates];
    
    if (template) {
      setTotalCalories(template.total_calories);
      setProtein(template.protein_g);
      setCarbs(template.carbs_g);
      setFat(template.fat_g);
      setMeals(template.meals.map((m, i) => ({
        id: `meal-${i}`,
        meal_type: m.meal_type as Meal['meal_type'],
        items: m.items.map((item, j) => ({ id: `${m.meal_type}-${j}`, name: item.name, calories: item.calories })),
      })));
    }
    setSuccess(false);
  };

  const addMealItem = (mealIndex: number) => {
    const newMeals = [...meals];
    newMeals[mealIndex] = {
      ...newMeals[mealIndex],
      items: [...newMeals[mealIndex].items, { id: `item-${Date.now()}`, name: '', calories: 0 }],
    };
    setMeals(newMeals);
  };

  const removeMealItem = (mealIndex: number, itemIndex: number) => {
    const newMeals = [...meals];
    newMeals[mealIndex] = {
      ...newMeals[mealIndex],
      items: newMeals[mealIndex].items.filter((_, i) => i !== itemIndex),
    };
    setMeals(newMeals);
  };

  const updateMealItem = (mealIndex: number, itemIndex: number, field: 'name' | 'calories', value: string | number) => {
    const newMeals = [...meals];
    newMeals[mealIndex] = {
      ...newMeals[mealIndex],
      items: newMeals[mealIndex].items.map((item, i) => 
        i === itemIndex ? { ...item, [field]: field === 'calories' ? Number(value) : value } : item
      ),
    };
    setMeals(newMeals);
  };

  const calculateTotals = () => {
    let calories = 0;
    meals.forEach(meal => {
      meal.items.forEach(item => { calories += item.calories; });
    });
    // Macro calculation is approximate
    return calories;
  };

  const handleSave = async () => {
    if (!selectedMember) return;
    
    setSaving(true);
    
    const dietPlan = {
      member_id: selectedMember.id,
      trainer_id: user!.id,
      goal_label: getGoalLabel(selectedMember.goal).label,
      total_calories: calculateTotals(),
      protein_g: protein,
      carbs_g: carbs,
      fat_g: fat,
      meals: meals.map(m => ({
        meal_type: m.meal_type,
        items: m.items.map(i => i.name),
        calories: m.items.reduce((sum, i) => sum + i.calories, 0),
      })),
    };

    try {
      await supabase.from('diet_plans').upsert(dietPlan, { onConflict: 'member_id' });
      
      // Send WhatsApp
      await sendWhatsAppDiet(selectedMember, dietPlan);
      
      setSuccess(true);
    } catch (error) {
      console.error('Failed to save diet plan:', error);
    } finally {
      setSaving(false);
    }
  };

  const sendWhatsAppDiet = async (member: Member, plan: { goal_label: string; total_calories: number; protein_g: number; carbs_g: number; fat_g: number; meals: Array<{ meal_type: string; calories: number; items: string[] }> }) => {
    const mealsText = plan.meals
      .map(
        (m) =>
          `🍽️ *${m.meal_type}* (${m.calories} kcal)\n` +
          m.items.map((item) => `• ${item}`).join('\n')
      )
      .join('\n\n');

    const message = gymConfig.whatsappTemplates.dietPlan({
      memberName: member.full_name,
      goalLabel: plan.goal_label,
      calories: plan.total_calories,
      protein: plan.protein_g,
      carbs: plan.carbs_g,
      fat: plan.fat_g,
      mealsText,
    });

    const whatsappUrl = getWhatsAppLink(member.phone, message);
    window.open(whatsappUrl, '_blank');
  };

  const mealIcons = {
    Breakfast: '🌅',
    Lunch: '🌞',
    Snack: '🍎',
    Dinner: '🌙',
  };

  if (loading) {
    return (
      <RoleLayout role="trainer" title={t('diet.title')}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      </RoleLayout>
    );
  }

  return (
    <RoleLayout role="trainer" title={t('diet.title')} subtitle={selectedMember ? `${selectedMember.full_name} · ${getGoalLabel(selectedMember.goal).label}` : t('diet.select_member')}>
      {/* Member Selector */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-600" />
          {t('diet.member')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {members.map((member) => (
            <button
              key={member.id}
              onClick={() => handleMemberSelect(member)}
              className={cn('p-3 rounded-xl border transition-all text-left', 
                selectedMember?.id === member.id ? 'bg-emerald-50 border-emerald-500' : 'border-gray-200 hover:border-gray-300'
              )}
            >
              <div className="flex items-center gap-2">
                <Avatar name={member.full_name} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{member.full_name}</p>
                  <Badge variant="outline" size="sm" className="text-xs">
                    {getGoalLabel(member.goal).icon} {getGoalLabel(member.goal).label}
                  </Badge>
                </div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {selectedMember && (
        <>
          {/* Macro Summary */}
          <Card className="mb-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Target className="w-5 h-5 text-emerald-600" />
              {t('diet.macros') || 'Macro Summary'}
            </h3>
            <div className="grid grid-cols-4 gap-3">
              <div className="p-3 bg-emerald-50 rounded-xl text-center">
                <p className="text-2xl font-bold text-emerald-600">{calculateTotals()}</p>
                <p className="text-xs text-gray-500">{t('diet.calories')}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl text-center">
                <p className="text-2xl font-bold text-blue-600">{protein}g</p>
                <p className="text-xs text-gray-500">{t('diet.protein')}</p>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl text-center">
                <p className="text-2xl font-bold text-amber-600">{carbs}g</p>
                <p className="text-xs text-gray-500">{t('diet.carbs')}</p>
              </div>
              <div className="p-3 bg-purple-50 rounded-xl text-center">
                <p className="text-2xl font-bold text-purple-600">{fat}g</p>
                <p className="text-xs text-gray-500">{t('diet.fat')}</p>
              </div>
            </div>
            
            <div className="mt-4 grid grid-cols-4 gap-3">
              <Input
                label={t('diet.calories')}
                type="number"
                value={totalCalories}
                onChange={(e) => setTotalCalories(parseInt(e.target.value) || 0)}
              />
              <Input
                label={t('diet.protein')}
                type="number"
                value={protein}
                onChange={(e) => setProtein(parseInt(e.target.value) || 0)}
              />
              <Input
                label={t('diet.carbs')}
                type="number"
                value={carbs}
                onChange={(e) => setCarbs(parseInt(e.target.value) || 0)}
              />
              <Input
                label={t('diet.fat')}
                type="number"
                value={fat}
                onChange={(e) => setFat(parseInt(e.target.value) || 0)}
              />
            </div>
          </Card>

          {/* Meals */}
          <Card className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <Utensils className="w-5 h-5 text-emerald-600" />
                {t('diet.meals') || 'Meal Plan'}
              </h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleSave} loading={saving}>
                  <Send className="w-4 h-4 mr-1" />
                  {t('diet.send_member')}
                </Button>
              </div>
            </div>
            
            <div className="space-y-4">
              {meals.map((meal, mealIndex) => (
                <div key={meal.id} className="border border-gray-100 rounded-xl overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{mealIcons[meal.meal_type as keyof typeof mealIcons]}</span>
                      <h4 className="font-medium text-gray-900 capitalize">{meal.meal_type.toLowerCase()}</h4>
                      <Badge variant="outline" size="sm">
                        {meal.items.reduce((sum, i) => sum + i.calories, 0)} kcal
                      </Badge>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => addMealItem(mealIndex)}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="p-4 space-y-2">
                    {meal.items.length === 0 ? (
                      <p className="text-center text-gray-400 py-4">{t('diet.no_items') || 'No items added yet'}</p>
                    ) : (
                      meal.items.map((item, itemIndex) => (
                        <div key={item.id} className="flex items-center gap-2">
                          <Input
                            placeholder={t('diet.item_placeholder') || 'Item name (e.g., 2 eggs, 1 roti)'}
                            value={item.name}
                            onChange={(e) => updateMealItem(mealIndex, itemIndex, 'name', e.target.value)}
                            className="flex-1"
                          />
                          <Input
                            type="number"
                            placeholder="kcal"
                            value={item.calories}
                            onChange={(e) => updateMealItem(mealIndex, itemIndex, 'calories', e.target.value)}
                            className="w-24"
                          />
                          <Button variant="ghost" size="sm" onClick={() => removeMealItem(mealIndex, itemIndex)} className="text-red-500">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Quick Templates */}
          <Card className="mb-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Zap className="w-5 h-5 text-emerald-600" />
              {t('diet.templates')}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {Object.entries(templates).map(([key, template]) => (
                <button
                  key={key}
                  onClick={() => {
                    setTotalCalories(template.total_calories);
                    setProtein(template.protein_g);
                    setCarbs(template.carbs_g);
                    setFat(template.fat_g);
                    setMeals(template.meals.map((m, i) => ({
                      id: `meal-${i}`,
                      meal_type: m.meal_type as Meal['meal_type'],
                      items: m.items.map((item, j) => ({ id: `${m.meal_type}-${j}`, name: item.name, calories: item.calories })),
                    })));
                  }}
                  className="p-3 rounded-xl border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50 transition-all text-left"
                >
                  <p className="font-medium text-gray-900">{template.name}</p>
                  <p className="text-sm text-gray-500 mt-1">{template.total_calories} kcal · P:{template.protein_g}g C:{template.carbs_g}g F:{template.fat_g}g</p>
                </button>
              ))}
            </div>
          </Card>

          {success && (
            <Card className="mb-4 border-emerald-200 bg-emerald-50 animate-slide-up">
              <div className="flex items-center gap-3 p-3">
                <CheckCircle className="w-6 h-6 text-emerald-500" />
                <p className="text-emerald-800">{t('diet.sent_whatsapp')}</p>
              </div>
            </Card>
          )}
        </>
      )}
    </RoleLayout>
  );
}