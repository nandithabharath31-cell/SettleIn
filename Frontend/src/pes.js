// pes.js: reads a PES SRN (like PES1UG26CS000) while the student types it,
// so the Register page can show their role, year and branch straight away.
// This is only for display: the backend (Backend/app/pes.py) checks the SRN
// again and is the one that really decides.

const SRN_PATTERN = /^PES([12])(UG|PG)(\d{2})([A-Z]{2})(\d{3})$/;
const FRESHER_INTAKE_YEAR = 2026;

const BRANCH_CODES = {
  CS: "CSE (Core)",
  AM: "CSE (AI & ML)",
  EC: "ECE",
  EE: "EEE",
  ME: "Mechanical",
  BT: "Biotechnology",
};

// yearLabel: 1 -> "1st year", 2 -> "2nd year", 3 -> "3rd year", 4 -> "4th year".
export function yearLabel(year) {
  const endings = { 1: "st", 2: "nd", 3: "rd" };
  return `${year}${endings[year] ?? "th"} year`;
}

// parseSrn: takes the typed SRN and returns
//   { ok: true, srn, email, role, year, branch, campus }  or  { ok: false, error }.
export function parseSrn(typed) {
  const srn = typed.trim().toUpperCase();
  const match = srn.match(SRN_PATTERN);
  if (!match) return { ok: false, error: "SRN should look like PES1UG26CS000" };

  const [, campusDigit, , yy, branchCode] = match;
  if (!BRANCH_CODES[branchCode]) {
    return { ok: false, error: "Branch code not recognised — contact support" };
  }
  const year = FRESHER_INTAKE_YEAR - (2000 + Number(yy)) + 1;
  if (year < 1) return { ok: false, error: "This SRN's intake year hasn't started yet" };
  if (year > 4) return { ok: false, error: "SettleIn is for current students (1st to 4th year)" };

  return {
    ok: true,
    srn,
    email: `${srn.toLowerCase()}@stu.pes.edu`,
    role: year === 1 ? "fresher" : "senior",
    year,
    branch: BRANCH_CODES[branchCode],
    campus: campusDigit === "1" ? "RR campus" : "EC campus",
  };
}
