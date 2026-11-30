export type AdminOverviewPayload = {
  generated_at: string;
  learners: {
    registered: number;
    with_active_access: number;
    active_recently: number;
  };
  recent_activity: {
    attempts_last_7_days: number;
    sessions_last_7_days: number;
  };
  review: {
    due_now: number;
    next_due_at: string | null;
    near_expiry: number;
    expired: number;
    active_cycles: number;
    paused_cycles: number;
  };
};