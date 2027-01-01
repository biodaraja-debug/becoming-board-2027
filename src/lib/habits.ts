export const HABIT_AREAS = [
  "Morning", "Spiritual", "Discipline", "Career", "Finance", "Intellectual", "Health", "Confidence", "Digital",
] as const;

export type Habit = {
  id: string; emoji: string; name: string; area: string; is_essential: boolean; sort_order: number;
  archived_at: string | null; updated_at?: string;
};
export const habitId = (h: Habit) => h.id;
