export const LAGOON_FACES = [2, 3, 4, 5, 6];

export function normalizeBid(bid) {
  const quantity = Number(bid?.quantity);
  const face = Number(bid?.face);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 6) return null;
  if (!LAGOON_FACES.includes(face)) return null;
  return { quantity, face };
}

export function bidRank(bid) {
  const clean = normalizeBid(bid);
  return clean ? clean.quantity * 10 + clean.face : -1;
}

export function isLegalRaise(current, next) {
  const clean = normalizeBid(next);
  if (!clean) return false;
  return !current || bidRank(clean) > bidRank(current);
}

export function countClaim(hands, face) {
  return hands.flat().filter((die) => die === 1 || die === face).length;
}

export function resolveChallenge(hands, bid) {
  const clean = normalizeBid(bid);
  if (!clean) throw new Error('A valid bid is required');
  const actual = countClaim(hands, clean.face);
  return { ...clean, actual, truthful: actual >= clean.quantity };
}

export function rollHand(count, random = Math.random) {
  return Array.from({ length: count }, () => Math.floor(random() * 6) + 1);
}

export function nextLegalBid(current, preferredFace = 2) {
  for (let quantity = 1; quantity <= 6; quantity += 1) {
    for (const face of LAGOON_FACES) {
      const bid = { quantity, face };
      if (face >= preferredFace && isLegalRaise(current, bid)) return bid;
    }
  }
  return null;
}
