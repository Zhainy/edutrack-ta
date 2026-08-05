/**
 * Default required platform hours for SENCE programs when cohort.requiredHours is not set.
 * This covers cohorts created before the requiredHours field was introduced.
 */
export const DEFAULT_REQUIRED_HOURS = 153;

export const RISK_THRESHOLDS = {
  hours: {
    critical: 50,
    warning: 75,
  },
  attendance: {
    critical: 70,
    warning: 85,
  },
  activities: {
    critical: 50,
    warning: 75,
  },
  inactivity: {
    critical: 7,
  },
  totalScore: {
    high: 70,
    medium: 40,
  },
} as const;

export const FACTOR_WEIGHTS = {
  hours: 0.40,
  attendance: 0.05,
  activities: 0.35,
  engagement: 0.20,
} as const;
