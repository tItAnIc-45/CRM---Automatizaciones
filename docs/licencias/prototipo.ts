export type LicenseStatus =
  | "pending_activation"
  | "active"
  | "expired"
  | "suspended"
  | "cancelled";

export interface LicenseConditions {
  startsAt: string;
  expiresAt: string;
  suspended?: boolean;
  cancelled?: boolean;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function assertIsoDate(value: string, fieldName: string): void {
  if (!ISO_DATE_PATTERN.test(value)) {
    throw new RangeError(`${fieldName} debe tener el formato YYYY-MM-DD.`);
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new RangeError(`${fieldName} no es una fecha válida.`);
  }
}

export function getLicenseStatus(
  license: LicenseConditions,
  asOf: string,
): LicenseStatus {
  assertIsoDate(license.startsAt, "startsAt");
  assertIsoDate(license.expiresAt, "expiresAt");
  assertIsoDate(asOf, "asOf");

  if (license.startsAt > license.expiresAt) {
    throw new RangeError("startsAt no puede ser posterior a expiresAt.");
  }

  if (license.cancelled) {
    return "cancelled";
  }

  if (license.suspended) {
    return "suspended";
  }

  if (asOf < license.startsAt) {
    return "pending_activation";
  }

  if (asOf > license.expiresAt) {
    return "expired";
  }

  return "active";
}
