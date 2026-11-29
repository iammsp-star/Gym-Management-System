'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { formatDate, getGoalLabel, cn } from '@/utils/helpers';
import { ClipboardList, Plus, Edit, Trash2, Calendar, Target, Flame, Zap, ExternalLink, Loader2, CheckCircle, Send } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Workout {
  id: string;
  member_id: string;
  title: string;
  scheduled_date: string;
  exercises: any[];
  member: { full_name: string; goal: string };
}

interface Exercise {
  name: string;
  sets: number;
  reps: string;
  video_url: string | null;
  completed: boolean;
}

export default function TrainerPlansPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const supabase = createClient();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<Workout | null>(null);
  const [formData, setFormData] = useState({
    member_id: '',
    title: '',
    scheduled_date: new Date().toISOString().split('T')[0],
    exercises: [] as Exercise[],
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    // Fetch assigned members
    const { data: membersData } = await supabase
      .from('users')
      .select('id, full_name, goal')
      .eq('assigned_trainer_id', user!.id)
      .eq('role', 'member')
      .order('full_name');
    
    if (membersData) setMembers(membersData);

    // Fetch workouts
    const { data: workoutsData } = await supabase
      .from('workouts')
      .select(`
        *,
        member:users!member_id(full_name, goal)
      `)
      .eq('trainer_id', user!.id)
      .order('scheduled_date', { ascending: false });
    
    if (workoutsData) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setWorkouts(workoutsData.map((w: any) => ({ ...w, exercises: w.exercises || [] })));
    }
    setLoading(false);
  };

  const resetForm = () => {
    setFormData({
      member_id: '',
      title: '',
      scheduled_date: new Date().toISOString().split('T')[0],
      exercises: [],
    });
    setEditingWorkout(null);
    setShowForm(false);
  };

  const handleSubmit = async () => {
    if (!formData.member_id || !formData.title) return;
    
    setLoading(true);
    
    try {
      if (editingWorkout) {
        await supabase
          .from('workouts')
          .update({
            title: formData.title,
            scheduled_date: formData.scheduled_date,
            exercises: formData.exercises,
          })
          .eq('id', editingWorkout.id);
      } else {
        await supabase.from('workouts').insert({
          trainer_id: user!.id,
          member_id: formData.member_id,
          title: formData.title,
          scheduled_date: formData.scheduled_date,
          exercises: formData.exercises,
        });
      }
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Failed to save workout:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this workout?')) return;
    
    await supabase.from('workouts').delete().eq('id', id);
    fetchData();
  };

  const addExercise = () => {
    setFormData(prev => ({
      ...prev,
      exercises: [...prev.exercises, { name: '', sets: 3, reps: '10-12', video_url: '', completed: false }],
    }));
  };

  const removeExercise = (index: number) => {
    setFormData(prev => ({
      ...prev,
      exercises: prev.exercises.filter((_, i) => i !== index),
    }));
  };

  const updateExercise = (index: number, field: keyof Exercise, value: any) => {
    setFormData(prev => ({
      ...prev,
      exercises: prev.exercises.map((e, i) => i === index ? { ...e, [field]: value } : e),
    }));
  };

  const editWorkout = (workout: Workout) => {
    setEditingWorkout(workout);
    setFormData({
      member_id: workout.member_id,
      title: workout.title,
      scheduled_date: workout.scheduled_date,
      exercises: workout.exercises || [],
    });
    setShowForm(true);
  };

  if (loading) {
    return (
      <RoleLayout role="trainer" title={t('nav.plans')}>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      </RoleLayout>
    );
  }

  return (
    <RoleLayout role="trainer" title={t('nav.plans')} subtitle={`${workouts.length} ${t('common.workouts')} • ${members.length} ${t('trainer.total_clients').toLowerCase()}`}>
      {/* Header Actions */}
      <Card className="mb-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">{t('nav.plans')}</h3>
          <Button onClick={() => { resetForm(); setShowForm(true); }}>
            <Plus className="w-4 h-4 mr-2" />
            {t('common.create_workout') || 'Create Workout'}
          </Button>
        </div>
      </Card>

      {/* Create/Edit Form */}
      {showForm && (
        <Card className="mb-4 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">
              {editingWorkout ? t('common.edit_workout') : t('common.create_workout')}
            </h3>
            <Button variant="ghost" size="sm" onClick={resetForm}>
              ✕
            </Button>
          </div>
          
          <div className="space-y-4">
            <Select
              label={t('diet.member')}
              options={members.map(m => ({ value: m.id, label: `${m.full_name} (${getGoalLabel(m.goal).label})` }))}
              placeholder={t('common.select_member')}
              value={formData.member_id}
              onChange={(e) => setFormData(prev => ({ ...prev, member_id: e.target.value }))}
            />
            
            <Input
              label={t('common.title') || 'Workout Title'}
              placeholder={t('common.workout_title_placeholder') || 'e.g., Chest + Triceps'}
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            />
            
            <Input
              label={t('common.date') || 'Scheduled Date'}
              type="date"
              value={formData.scheduled_date}
              onChange={(e) => setFormData(prev => ({ ...prev, scheduled_date: e.target.value }))}
            />
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('workout.exercises')}</label>
              <div className="space-y-3">
                {formData.exercises.length === 0 ? (
                  <p className="text-center text-gray-400 py-4">{t('common.no_exercises')}</p>
                ) : (
                  formData.exercises.map((exercise, index) => (
                    <div key={index} className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
                      <Input
                        placeholder={t('workout.exercise_name') || 'Exercise name'}
                        value={exercise.name}
                        onChange={(e) => updateExercise(index, 'name', e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        placeholder="Sets"
                        value={exercise.sets}
                        onChange={(e) => updateExercise(index, 'sets', parseInt(e.target.value) || 0)}
                        className="w-20"
                      />
                      <Input
                        placeholder="Reps"
                        value={exercise.reps}
                        onChange={(e) => updateExercise(index, 'reps', e.target.value)}
                        className="w-28"
                      />
                      <Input
                        placeholder="Video URL"
                        value={exercise.video_url || ''}
                        onChange={(e) => updateExercise(index, 'video_url', e.target.value)}
                        className="flex-1"
                      />
                      <Button variant="ghost" size="sm" onClick={() => removeExercise(index)} className="text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))
                )}
                <Button variant="outline" size="sm" onClick={addExercise} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  {t('common.add_exercise')}
                </Button>
              </div>
            </div>
            
            <div className="flex gap-3 pt-4 border-t border-gray-100">
              <Button variant="secondary" fullWidth onClick={resetForm}>
                {t('common.cancel')}
              </Button>
              <Button fullWidth loading={loading} onClick={handleSubmit}>
                {editingWorkout ? t('common.update') : t('common.create')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Workouts List */}
      <Card>
        {workouts.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <ClipboardList className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">{t('common.no_workouts')}</h3>
            <p className="text-gray-500 text-sm mb-4">{t('common.create_first_workout')}</p>
            <Button onClick={() => { resetForm(); setShowForm(true); }}>
              <Plus className="w-4 h-4 mr-2" />
              {t('common.create_workout')}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {workouts.map((workout) => (
              <div key={workout.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:bg-gray-50">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <ClipboardList className="w-6 h-6 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 truncate">{workout.title}</p>
                    <Badge variant="outline" size="sm">{workout.exercises.length} {t('common.exercises')}</Badge>
                  </div>
                  <p className="text-sm text-gray-500 truncate">{workout.member.full_name} • {getGoalLabel(workout.member.goal).label}</p>
                  <p className="text-xs text-gray-400">{t('common.scheduled_for')}: {formatDate(workout.scheduled_date)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => editWorkout(workout)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(workout.id)} className="text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </RoleLayout>
  );
}