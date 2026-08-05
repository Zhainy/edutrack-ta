export { calculateRisk } from './lib/calculator';
export { computeCohortRisks, computeRisksFromPreloadedData } from './lib/compute-cohort-risks';
export type { StudentRiskResult, PreloadedCohortData } from './lib/compute-cohort-risks';
export type { RiskInput, RiskOutput, RiskFactor, RiskMetrics } from './types';
export { RISK_THRESHOLDS, FACTOR_WEIGHTS, DEFAULT_REQUIRED_HOURS } from './config/thresholds';
