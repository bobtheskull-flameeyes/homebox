export type MaintenanceValidationError = "name" | "date" | "cost" | null;

export interface MaintenanceEntryInput {
  name: string;
  completedDate: string;
  scheduledDate: string;
  cost: string;
}

/**
 * Client-side mirror of the backend rules (repo_maintenance_entry.go):
 * name is required, and at least one of completed/scheduled date must be
 * set. Validating here keeps the dialog open with its content intact
 * instead of round-tripping to a generic "Failed to create entry" toast.
 */
export function validateMaintenanceEntry(entry: MaintenanceEntryInput): MaintenanceValidationError {
  if (!entry.name.trim()) {
    return "name";
  }
  if (!entry.completedDate && !entry.scheduledDate) {
    return "date";
  }
  if (entry.cost.trim() !== "" && Number.isNaN(Number(entry.cost))) {
    return "cost";
  }
  return null;
}
