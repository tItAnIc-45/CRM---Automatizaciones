import assert from "node:assert/strict";
import test from "node:test";
import { getLicenseStatus } from "./prototipo.ts";

test("queda pendiente antes de la fecha de inicio", () => {
  assert.equal(
    getLicenseStatus(
      { startsAt: "2026-06-10", expiresAt: "2026-07-09" },
      "2026-06-09",
    ),
    "pending_activation",
  );
});

test("se activa durante el periodo de vigencia", () => {
  assert.equal(
    getLicenseStatus(
      { startsAt: "2026-06-10", expiresAt: "2026-07-09" },
      "2026-06-20",
    ),
    "active",
  );
});

test("el día de inicio y el día de vencimiento son inclusivos", () => {
  const license = { startsAt: "2026-06-10", expiresAt: "2026-07-09" };

  assert.equal(getLicenseStatus(license, "2026-06-10"), "active");
  assert.equal(getLicenseStatus(license, "2026-07-09"), "active");
});

test("vence al día siguiente de la fecha de expiración", () => {
  assert.equal(
    getLicenseStatus(
      { startsAt: "2026-06-10", expiresAt: "2026-07-09" },
      "2026-07-10",
    ),
    "expired",
  );
});

test("la suspensión manual prevalece sobre las fechas", () => {
  assert.equal(
    getLicenseStatus(
      {
        startsAt: "2026-06-10",
        expiresAt: "2026-07-09",
        suspended: true,
      },
      "2026-06-20",
    ),
    "suspended",
  );
});

test("la cancelación prevalece sobre la suspensión", () => {
  assert.equal(
    getLicenseStatus(
      {
        startsAt: "2026-06-10",
        expiresAt: "2026-07-09",
        suspended: true,
        cancelled: true,
      },
      "2026-06-20",
    ),
    "cancelled",
  );
});

test("rechaza fechas inválidas y rangos invertidos", () => {
  assert.throws(
    () =>
      getLicenseStatus(
        { startsAt: "2026-02-30", expiresAt: "2026-07-09" },
        "2026-06-20",
      ),
    RangeError,
  );
  assert.throws(
    () =>
      getLicenseStatus(
        { startsAt: "2026-07-10", expiresAt: "2026-07-09" },
        "2026-06-20",
      ),
    RangeError,
  );
});
