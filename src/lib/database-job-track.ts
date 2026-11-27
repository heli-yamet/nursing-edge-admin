export const DATABASE_JOB_TRACK_KEY = "ne_database_job_track";

export const DATABASE_JOB_ARMED_EVENT = "ne-database-job-armed";

export function armDatabaseJobTracking(): void {
  sessionStorage.setItem(DATABASE_JOB_TRACK_KEY, "1");
  window.dispatchEvent(new Event(DATABASE_JOB_ARMED_EVENT));
}

export function disarmDatabaseJobTracking(): void {
  sessionStorage.removeItem(DATABASE_JOB_TRACK_KEY);
}

export function isDatabaseJobTrackingArmed(): boolean {
  return sessionStorage.getItem(DATABASE_JOB_TRACK_KEY) === "1";
}