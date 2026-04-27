import type { ValidationResult } from '../session/session-context.js';
import {
  auditStructure,
  auditSeoGeo,
  auditInstructionCompliance,
  auditVisualCompliance,
  type AuditInput,
} from './auditors.js';

export function runValidation(input: AuditInput): ValidationResult {
  const audits = [
    auditStructure(input),
    auditSeoGeo(input),
    auditInstructionCompliance(input),
    auditVisualCompliance(input),
  ];

  return {
    passed: audits.every((a) => a.passed),
    audits,
  };
}
