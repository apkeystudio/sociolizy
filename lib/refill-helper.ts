/**
 * Refill eligibility detection helper for SMM services.
 * Accurately analyzes service name, description, and flags to determine
 * if an automated refill / replenishment guarantee is offered.
 */
export function isServiceRefillEligible(service?: {
  service_name?: string | null;
  desc?: string | null;
  refill?: boolean | null;
}): boolean {
  if (!service) return false;
  if (service.refill === true) return true;

  const name = (service.service_name || "").normalize("NFKD").toLowerCase();
  const desc = (service.desc || "").normalize("NFKD").toLowerCase();

  // Explicit negative keywords where refill is NOT offered
  const noRefillPatterns = [
    "no refill",
    "no-refill",
    "without refill",
    "non refill",
    "refill: no",
    "refill:no",
    "no drop - no refill",
    "[refill: no]",
    "no refill guarantee",
  ];

  if (noRefillPatterns.some((p) => name.includes(p))) {
    return false;
  }

  // Refill indicators in service name
  const refillKeywords = [
    "refill",
    "garansi",
    "guarantee",
    "guaranteed",
    "auto refill",
    "refill button",
    "lifetime refill",
  ];

  const hasNameRefill = refillKeywords.some((k) => name.includes(k)) || /\br\d+d\b/i.test(name);
  if (hasNameRefill) return true;

  if (noRefillPatterns.some((p) => desc.includes(p))) {
    return false;
  }

  if (
    desc.includes("refill period") ||
    desc.includes("refill warranty") ||
    desc.includes("days refill") ||
    desc.includes("refill: 30 days")
  ) {
    return true;
  }

  return false;
}
