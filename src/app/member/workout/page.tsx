'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { formatDate, cn } from '@/utils/helpers';
import { Dumbbell, CheckCircle, Circle, PlayCircle, Clock, Target, Zap } from 'lucide-react';

interface Exercise {
  name: string;
  sets: number;
  reps: string;
  video_url: string | null;
  completed: boolean;
}

interface Workout {
  id: string;
  title: string;
  scheduled_date: string;
  exercises: Exercise[];
  trainer?: { full_name: string };
}

export default function MemberWorkoutPage() {
  const { user } = useAuthStore();
  useLanguage();
  const router = useRouter();
  const supabase = createClient();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    if (user) {
      fetchTodaysWorkout();
    }
  }, [user]);

  const fetchTodaysWorkout = async () => {
    const today = new Date().toISOString().split('T')[0];
    
    const { data } = await supabase
      .from('workouts')
      .select('*, trainer:users!trainer_id(full_name)')
      .eq('member_id', user!.id)
      .eq('scheduled_date', today)
      .limit(1)
      .single();
    
    if (data) {
      setWorkout({
        ...data,
        exercises: data.exercises || [],
      });
      setCompletedCount(data.exercises?.filter((e: Exercise) => e.completed).length || 0);
    }
    setLoading(false);
  };

  const toggleExercise = async (exerciseIndex: number) => {
    if (!workout) return;
    
    const updatedExercises = [...workout.exercises];
    updatedExercises[exerciseIndex].completed = !updatedExercises[exerciseIndex].completed;
    
    const newCompletedCount = updatedExercises.filter(e => e.completed).length;
    setCompletedCount(newCompletedCount);
    
    setWorkout(prev => prev ? { ...prev, exercises: updatedExercises } : null);
    
    // Update in database
    await supabase
      .from('workouts')
      .update({ exercises: updatedExercises })
      .eq('id', workout.id);
  };

  const openVideo = (url: string | null) => {
    if (url) {
      window.open(url, '_blank');
    }
  };

  if (loading) {
    return (
      <RoleLayout role="member" title={t('nav.workout')}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
        </div>
      </RoleLayout>
    );
  }

  if (!workout) {
    return (
      <RoleLayout role="member" title={t('nav.workout')} subtitle={t('workout.trainer')}>
        <Card className="text-center py-12">
          <div className="w-20 h-20 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <Dumbbell className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('workout.no_workout')}</h3>
          <p className="text-gray-500 text-sm mb-6">{t('workout.ask_trainer')}</p>
          <Button variant="outline" onClick={() => router.push('/member/profile')}>
            <Target className="w-4 h-4 mr-2" />
            {t('common.view_profile')}
          </Button>
        </Card>
      </RoleLayout>
    );
  }

  const progress = workout.exercises.length > 0 ? (completedCount / workout.exercises.length) * 100 : 0;

  return (
    <RoleLayout role="member" title={t('workout.title')} subtitle={`${workout.title} · ${t('workout.trainer')} ${workout.trainer?.full_name || ''}`}>
      {/* Progress Card */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900">{t('workout.progress')}</h3>
          <span className="text-sm font-medium text-emerald-600">
            {completedCount}/{workout.exercises.length}
          </span>
        </div>
        <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-emerald-500 rounded-full transition-all duration-300" 
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-gray-500 mt-2 text-right">
          {Math.round(progress)}% {t('common.complete')}
        </p>
      </Card>

      {/* Workout Details */}
      <Card className="mb-4">
        <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-xl">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
            <Dumbbell className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">{workout.title}</h4>
            <p className="text-sm text-gray-500">
              {t('common.scheduled_for')}: {formatDate(workout.scheduled_date)}
            </p>
          </div>
          <div className="flex-1 text-right">
            <Badge variant="outline" className="text-sm">
              {workout.exercises.length} {t('common.exercises')}
            </Badge>
          </div>
        </div>
      </Card>

      {/* Exercises List */}
      <Card>
        <div className="space-y-3">
          {workout.exercises.map((exercise, index) => (
            <div 
              key={index}
              className={cn('p-4 rounded-xl border transition-all', exercise.completed ? 'bg-emerald-50 border-emerald-100' : 'bg-white border-gray-100 hover:border-gray-200')}
              onClick={() => toggleExercise(index)}
            >
              <div className="flex items-start gap-4">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', exercise.completed ? 'bg-emerald-100' : 'bg-gray-100')}>
                  {exercise.completed ? (
                    <CheckCircle className="w-6 h-6 text-emerald-500" />
                  ) : (
                    <Circle className="w-6 h-6 text-gray-400" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h5 className={cn('font-medium text-gray-900', exercise.completed ? 'line-through text-gray-400' : '')}>
                    {exercise.name}
                  </h5>
                  <div className="flex items-center gap-4 mt-1">
                    <span className="text-sm text-gray-500 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5" />
                      {exercise.sets} × {exercise.reps}
                    </span>
                    {exercise.video_url && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={(e) => { e.stopPropagation(); openVideo(exercise.video_url); }}
                        className="text-gray-400 hover:text-emerald-600"
                      >
                        <PlayCircle className="w-4 h-4 mr-1" />
                        {t('workout.video')}
                      </Button>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button 
                    variant={exercise.completed ? 'primary' : 'outline'} 
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); toggleExercise(index); }}
                    className="h-8"
                  >
                    {exercise.completed ? t('workout.complete') : t('workout.mark_complete')}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {completedCount === workout.exercises.length && workout.exercises.length > 0 && (
          <div className="mt-4 p-4 bg-emerald-50 rounded-xl text-center animate-slide-up">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-2">
              <CheckCircle className="w-6 h-6 text-emerald-500" />
            </div>
            <h4 className="font-semibold text-emerald-800 mb-1">{t('workout.all_complete') || 'Workout Complete!'}</h4>
            <p className="text-sm text-emerald-600">{t('workout.great_job') || 'Great job today!'}</p>
          </div>
        )}
      </Card>

      {/* Tips */}
      <Card variant="outlined">
        <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-500" />
          {t('workout.tips') || 'Quick Tips'}
        </h4>
        <ul className="space-y-2 text-sm text-gray-600">
          <li className="flex items-center gap-2">💧 {t('workout.tip_hydrate') || 'Stay hydrated during workout'}</li>
          <li className="flex items-center gap-2">🫁 {t('workout.tip_breathe') || 'Focus on breathing: exhale on exertion'}</li>
          <li className="flex items-center gap-2">⏱️ {t('workout.tip_rest') || 'Rest 60-90s between sets'}</li>
          <li className="flex items-center gap-2">📝 {t('workout.tip_log') || 'Log your weights for progress tracking'}</li>
        </ul>
      </Card>
    </RoleLayout>
  );
}