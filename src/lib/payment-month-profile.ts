import profiles from "@/data/payment-month-profiles.json";

export const paymentMonthProfiles = profiles;

/** A selected program must never fall back to the whole roster. */
export function paymentMonthProfile(programName?: string) {
  if (programName === undefined) return profiles;
  const normalize = (name: string) => name.normalize("NFKC").replace(/\s/g, "");
  return profiles.programs.find(row => normalize(row.name) === normalize(programName)) ?? null;
}
