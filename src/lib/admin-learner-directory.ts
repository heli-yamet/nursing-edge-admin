export type AdminLearnerDirectoryRow = {
  learner_id: string | null;
  entitlement_id: string | null;
  email: string;
  first_name: string;
  status: string;
  created_at: string;
  profile_available: boolean;
  request_context: string | null;
};

export function learnerDirectoryLabel(row: AdminLearnerDirectoryRow): string {
  const name = row.first_name.trim();
  if (name) {
    return `${name} · ${row.email}`;
  }
  return row.email;
}

export function matchesDirectoryFilter(
  row: AdminLearnerDirectoryRow,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  return (
    row.email.toLowerCase().includes(needle) ||
    row.first_name.toLowerCase().includes(needle)
  );
}

/** Max options shown in the Learners combobox list at once. */
export const LEARNER_COMBOBOX_OPTION_CAP = 100;

/** Accounts table renders this many rows before appending more on scroll. */
export const ACCOUNTS_LEARNERS_TABLE_PAGE = 50;