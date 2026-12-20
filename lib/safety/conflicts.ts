import {
  SOURCE_PRECEDENCE_TIERS,
  type ConflictClaim,
  type SourceConflict,
  type SourcePrecedenceTier,
  type SourceScope,
  type SourceType,
} from "@/types";

const PRECEDENCE_RANK: Readonly<Record<SourcePrecedenceTier, number>> = {
  branch_official: 0,
  regional_official: 1,
  chain_official: 2,
  third_party: 3,
  ai_inference: 4,
};

export function resolvePrecedenceTier(
  sourceType: SourceType,
  scope: SourceScope,
  isInferred = false,
): SourcePrecedenceTier {
  if (isInferred) {
    return "ai_inference";
  }
  if (sourceType === "official") {
    if (scope === "branch") return "branch_official";
    if (scope === "regional") return "regional_official";
    return "chain_official";
  }
  if (sourceType === "third_party") {
    return "third_party";
  }
  return "ai_inference";
}

export function sortClaimsByPrecedence(
  claims: readonly ConflictClaim[],
): ConflictClaim[] {
  return [...claims].sort(
    (a, b) =>
      PRECEDENCE_RANK[a.precedenceTier] - PRECEDENCE_RANK[b.precedenceTier],
  );
}

export interface SourcedAssertion {
  readonly domain: SourceConflict["domain"];
  readonly subject: string;
  /** Canonical normalized verdict used to detect contradictions (e.g. "contains" vs "not_declared", "halal_verified" vs "not_halal"). */
  readonly normalizedValue: string;
  readonly countryCode?: string | null;
  readonly claim: ConflictClaim;
}

/**
 * Detects contradictions across sources without silently resolving them.
 * Source precedence orders the returned claims, NEVER hides a disagreement.
 * Also flags UK vs non-UK regional mismatches when assertions share a subject.
 */
export function detectSourceConflicts(
  assertions: readonly SourcedAssertion[],
): SourceConflict[] {
  const bySubject = new Map<string, SourcedAssertion[]>();
  for (const assertion of assertions) {
    const key = `${assertion.domain}::${assertion.subject.trim().toLowerCase()}`;
    const group = bySubject.get(key);
    if (group) {
      group.push(assertion);
    } else {
      bySubject.set(key, [assertion]);
    }
  }

  const conflicts: SourceConflict[] = [];

  for (const [, group] of bySubject.entries()) {
    if (group.length < 2) {
      continue;
    }

    const distinctVerdicts = new Set(
      group.map((g) => g.normalizedValue.trim().toLowerCase()),
    );
    const distinctCountries = new Set(
      group
        .map((g) => g.countryCode?.trim().toUpperCase())
        .filter((code): code is string => Boolean(code)),
    );

    const hasVerdictConflict = distinctVerdicts.size > 1;
    const hasCountryMismatch = distinctCountries.size > 1;

    if (!hasVerdictConflict && !hasCountryMismatch) {
      continue;
    }

    const sortedClaims = sortClaimsByPrecedence(group.map((g) => g.claim));
    const first = sortedClaims[0]!;
    const second = sortedClaims[1]!;
    const rest = sortedClaims.slice(2);
    const sample = group[0]!;

    const summary = hasCountryMismatch && !hasVerdictConflict
      ? `Sources come from different countries (${Array.from(distinctCountries).join(" vs ")}). Do not apply another country's menu policy to this branch.`
      : `Multiple sources disagree on ${sample.subject}. Review every source below and confirm directly with restaurant staff.`;

    conflicts.push({
      id: `conflict-${sample.domain}-${sample.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      domain: sample.domain,
      subject: sample.subject,
      summary,
      claims: [first, second, ...rest],
    });
  }

  return conflicts;
}

export { SOURCE_PRECEDENCE_TIERS };
