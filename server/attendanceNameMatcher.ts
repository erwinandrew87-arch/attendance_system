export type AttendanceNameMatchStatus = "exact" | "normalized" | "similar" | "ambiguous" | "unmatched";

export interface AttendanceStaffDirectoryEntry {
  personId?: string | null;
  personName: string;
}

export interface AttendanceNameCandidate {
  personId?: string | null;
  personName: string;
  score: number;
}

export interface AttendanceNameMatch {
  csvName: string;
  status: AttendanceNameMatchStatus;
  personId?: string;
  personName?: string;
  score: number;
  candidates: AttendanceNameCandidate[];
}

export function normalizeAttendanceName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("id-ID")
    .replace(/[’'`]/g, "")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function tokenKey(value: string) {
  return normalizeAttendanceName(value)
    .split(" ")
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .join(" ");
}

function levenshtein(left: string, right: string) {
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;

  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;
    for (let column = 1; column <= right.length; column += 1) {
      const above = previous[column];
      const insertion = previous[column] + 1;
      const deletion = previous[column - 1] + 1;
      const substitution = diagonal + (left[row - 1] === right[column - 1] ? 0 : 1);
      previous[column] = Math.min(insertion, deletion, substitution);
      diagonal = above;
    }
  }
  return previous[right.length];
}

function similarityScore(left: string, right: string) {
  const normalizedLeft = normalizeAttendanceName(left);
  const normalizedRight = normalizeAttendanceName(right);
  if (!normalizedLeft || !normalizedRight) return 0;
  if (normalizedLeft === normalizedRight) return 1;

  const leftTokens = new Set(normalizedLeft.split(" "));
  const rightTokens = new Set(normalizedRight.split(" "));
  const sharedTokens = Array.from(leftTokens).filter((token) => rightTokens.has(token)).length;
  const tokenUnion = new Set(Array.from(leftTokens).concat(Array.from(rightTokens))).size;
  const tokenSimilarity = tokenUnion ? sharedTokens / tokenUnion : 0;
  const maxLength = Math.max(normalizedLeft.length, normalizedRight.length);
  const characterSimilarity = maxLength
    ? 1 - levenshtein(normalizedLeft, normalizedRight) / maxLength
    : 0;

  return Math.max(characterSimilarity, tokenSimilarity * 0.85 + characterSimilarity * 0.15);
}

function candidateList(csvName: string, directory: AttendanceStaffDirectoryEntry[]) {
  return directory
    .filter((entry) => entry.personName.trim())
    .map((entry) => ({
      personId: entry.personId ?? undefined,
      personName: entry.personName,
      score: similarityScore(csvName, entry.personName),
      normalized: normalizeAttendanceName(entry.personName),
      orderedTokens: tokenKey(entry.personName),
    }))
    .sort((left, right) => right.score - left.score || left.personName.localeCompare(right.personName));
}

export function matchAttendanceName(
  csvName: string,
  directory: AttendanceStaffDirectoryEntry[],
): AttendanceNameMatch {
  const cleanedName = csvName.trim();
  if (!cleanedName || !directory.length) {
    return { csvName, status: "unmatched", score: 0, candidates: [] };
  }

  // Handle explicit alias mapping: Setiawan = Iwan, Zakaria = Zacharia / Zakarian
  const normClean = normalizeAttendanceName(cleanedName);
  const exactEntries = directory.filter(entry => normalizeAttendanceName(entry.personName) === normClean);
  if (exactEntries.length === 1) {
    const entry = exactEntries[0];
    return {csvName, status: "exact", personId: entry.personId ?? undefined, personName: entry.personName, score: 1, candidates: [{personId: entry.personId ?? undefined, personName: entry.personName, score: 1}]};
  }
  if (exactEntries.length > 1) {
    return {csvName, status: "ambiguous", score: 1, candidates: exactEntries.map(entry => ({personId: entry.personId ?? undefined, personName: entry.personName, score: 1}))};
  }
  // Existing reports use Ida for the registered Idawanti profile. Only accept a
  // unique profile; this is not general substring matching for arbitrary names.
  if (normClean === "ida") {
    const entries = directory.filter(entry => normalizeAttendanceName(entry.personName).split(" ")[0] === "idawanti");
    if (entries.length === 1) {
      const entry = entries[0];
      return {csvName, status: "exact", personId: entry.personId ?? undefined, personName: entry.personName, score: 1, candidates: [{personId: entry.personId ?? undefined, personName: entry.personName, score: 1}]};
    }
    if (entries.length > 1) {
      return {csvName, status: "ambiguous", score: 1, candidates: entries.map(entry => ({personId: entry.personId ?? undefined, personName: entry.personName, score: 1}))};
    }
  }
  if (normClean === "iwan" || normClean.includes("setiawan")) {
    const setiawanEntry = directory.find(e => normalizeAttendanceName(e.personName).includes("setiawan"));
    if (setiawanEntry) {
      return {
        csvName,
        status: "exact",
        personId: setiawanEntry.personId ?? undefined,
        personName: setiawanEntry.personName,
        score: 1,
        candidates: [{ personId: setiawanEntry.personId ?? undefined, personName: setiawanEntry.personName, score: 1 }]
      };
    }
  }
  if (normClean.includes("zakari") || normClean.includes("zachari")) {
    const zakariaEntry = directory.find(e => normalizeAttendanceName(e.personName).includes("zakaria"));
    if (zakariaEntry) {
      return {
        csvName,
        status: "exact",
        personId: zakariaEntry.personId ?? undefined,
        personName: zakariaEntry.personName,
        score: 1,
        candidates: [{ personId: zakariaEntry.personId ?? undefined, personName: zakariaEntry.personName, score: 1 }]
      };
    }
  }

  const normalized = normalizeAttendanceName(cleanedName);
  const orderedTokens = tokenKey(cleanedName);
  const candidates = candidateList(cleanedName, directory);
  const exact = candidates.filter((candidate) => candidate.normalized === normalized);
  const reordered = candidates.filter((candidate) => candidate.orderedTokens === orderedTokens);
  const requestedTokens = normalized.split(" ").filter(Boolean);
  const uniqueTokenSubset = requestedTokens.length > 0
    ? candidates.filter((candidate) => requestedTokens.every((token) => candidate.normalized.split(" ").includes(token)))
    : [];

  if (exact.length === 1) {
    const candidate = exact[0];
    return {
      csvName,
      status: "exact",
      personId: candidate.personId,
      personName: candidate.personName,
      score: 1,
      candidates: exact.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
    };
  }
  if (exact.length > 1) {
    return {
      csvName,
      status: "ambiguous",
      score: 1,
      candidates: exact.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
    };
  }
  if (reordered.length === 1) {
    const candidate = reordered[0];
    return {
      csvName,
      status: "normalized",
      personId: candidate.personId,
      personName: candidate.personName,
      score: 0.99,
      candidates: reordered.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
    };
  }
  if (reordered.length > 1) {
    return {
      csvName,
      status: "ambiguous",
      score: reordered[0]?.score ?? 0,
      candidates: reordered.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
    };
  }
  if (uniqueTokenSubset.length === 1 && requestedTokens.length < uniqueTokenSubset[0].normalized.split(" ").length) {
    const candidate = uniqueTokenSubset[0];
    return {
      csvName,
      status: "similar",
      personId: candidate.personId,
      personName: candidate.personName,
      score: Math.max(candidate.score, 0.8),
      candidates: uniqueTokenSubset.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
    };
  }
  if (uniqueTokenSubset.length > 1 && requestedTokens.length < uniqueTokenSubset[0].normalized.split(" ").length) {
    return {
      csvName,
      status: "ambiguous",
      score: uniqueTokenSubset[0]?.score ?? 0,
      candidates: uniqueTokenSubset.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
    };
  }

  const best = candidates[0];
  const second = candidates[1];
  const minimumScore = 0.78;
  const minimumMargin = 0.08;
  if (!best || best.score < minimumScore) {
    return {
      csvName,
      status: "unmatched",
      score: best?.score ?? 0,
      candidates: candidates.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
    };
  }
  if (second && best.score - second.score < minimumMargin) {
    return {
      csvName,
      status: "ambiguous",
      score: best.score,
      candidates: candidates.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
    };
  }

  return {
    csvName,
    status: "similar",
    personId: best.personId,
    personName: best.personName,
    score: best.score,
    candidates: candidates.slice(0, 3).map(({ personId, personName, score }) => ({ personId, personName, score })),
  };
}

export function buildAttendanceNameMatches(
  csvNames: string[],
  directory: AttendanceStaffDirectoryEntry[],
) {
  return Array.from(new Set(csvNames.map((name) => name.trim()).filter(Boolean)))
    .map((csvName) => matchAttendanceName(csvName, directory));
}

export function matchStatusLabel(status: AttendanceNameMatchStatus) {
  return {
    exact: "Cocok persis",
    normalized: "Cocok setelah normalisasi",
    similar: "Cocok berdasarkan kemiripan",
    ambiguous: "Perlu pemeriksaan manual",
    unmatched: "Belum cocok",
  }[status];
}
