export interface Cohort {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  totalHours: number;
  /** Minimum platform connection hours required for approval (e.g. 153). */
  requiredHours?: number;
  /** Minimum activity completion percentage required for approval (e.g. 90). */
  requiredActivityCompletionPercent?: number;
  region?: string;
  schedule?: string;
  instructor?: string;
  description?: string;
  syllabusUrl?: string;
  createdAt: string;
  updatedAt: string;
}
