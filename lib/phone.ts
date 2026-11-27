const COUNTRY_CODE = "55";

export function normalizePhoneBR(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  digits = digits.replace(/^0+/, "");

  if (digits.startsWith(COUNTRY_CODE) && digits.length >= 12) {
    digits = digits.slice(COUNTRY_CODE.length);
  }

  if (digits.length !== 11) {
    return null;
  }

  const ddd = Number(digits.slice(0, 2));

  if (!Number.isInteger(ddd) || ddd < 11 || ddd > 99) {
    return null;
  }

  if (digits[2] !== "9") {
    return null;
  }

  return `+${COUNTRY_CODE}${digits}`;
}

export function formatPhoneBR(e164: string): string {
  const national = normalizePhoneBR(e164)?.slice(3) ?? e164;

  if (national.length !== 11) {
    return e164;
  }

  return `(${national.slice(0, 2)}) ${national.slice(2, 7)}-${national.slice(7)}`;
}

export function maskPhone(e164: string): string {
  const national = normalizePhoneBR(e164)?.slice(3) ?? e164;

  if (national.length !== 11) {
    return e164;
  }

  return `(${national.slice(0, 2)}) ${national[2]}****-${national.slice(7)}`;
}
