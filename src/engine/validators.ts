// Validators as specified in problem prompt

// Luhn algorithm for credit card numbers
export function luhnValid(num: string): boolean {
  const d = num.replace(/\D/g, "");
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0, dbl = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = +d[i];
    if (dbl) { n *= 2; if (n > 9) n -= 9; }
    sum += n; dbl = !dbl;
  }
  return sum % 10 === 0;
}

// Verhoeff tables and checksum for Aadhaar
export const VERHOEFF_D = [
  [0,1,2,3,4,5,6,7,8,9],
  [1,2,3,4,0,6,7,8,9,5],
  [2,3,4,0,1,7,8,9,5,6],
  [3,4,0,1,2,8,9,5,6,7],
  [4,0,1,2,3,9,5,6,7,8],
  [5,9,8,7,6,0,4,3,2,1],
  [6,5,9,8,7,1,0,4,3,2],
  [7,6,5,9,8,2,1,0,4,3],
  [8,7,6,5,9,3,2,1,0,4],
  [9,8,7,6,5,4,3,2,1,0]
];

export const VERHOEFF_P = [
  [0,1,2,3,4,5,6,7,8,9],
  [1,5,7,6,2,8,3,0,9,4],
  [5,8,0,3,7,9,6,1,4,2],
  [8,0,1,3,2,4,9,6,7,5],
  [9,4,5,3,1,2,6,8,7,0],
  [4,2,8,6,5,7,3,9,0,1],
  [2,7,9,3,8,0,6,4,1,5],
  [7,0,4,6,9,1,3,2,5,8]
];

export function verhoeffValid(num: string): boolean {
  const d = num.replace(/\D/g, "");
  if (d.length !== 12 || d[0] === "0" || d[0] === "1") return false;
  let c = 0;
  for (let i = 0; i < d.length; i++) c = VERHOEFF_D[c][VERHOEFF_P[i % 8][+d[d.length - 1 - i]]];
  return c === 0;
}

// PAN 4th character holder validation
export const PAN_HOLDER_TYPES: Record<string, string> = {
  P: 'Individual (Person)',
  C: 'Company',
  H: 'HUF (Hindu Undivided Family)',
  F: 'Firm / Partnership',
  A: 'Association of Persons (AOP)',
  T: 'Trust',
  B: 'Body of Individuals (BOI)',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
  G: 'Government Agency',
};

export function panHolderValid(pan: string): boolean {
  if (pan.length !== 10) return false;
  const fourthChar = pan[3].toUpperCase();
  return fourthChar in PAN_HOLDER_TYPES;
}

// IPv4 octet validation
export function ipv4Valid(ip: string): boolean {
  const octets = ip.split('.');
  if (octets.length !== 4) return false;
  for (const oct of octets) {
    if (!/^\d{1,3}$/.test(oct)) return false;
    const num = parseInt(oct, 10);
    if (num < 0 || num > 255) return false;
    // Disallow leading zeros unless it's just '0'
    if (oct.length > 1 && oct.startsWith('0')) return false;
  }
  return true;
}

// Card network label helper: 4 = Visa, 5 or 2 = Mastercard, 3 = Amex, 6 = Discover
export function getCardNetwork(cardNum: string): 'Visa' | 'Mastercard' | 'Amex' | 'Discover' | 'Unknown' {
  const clean = cardNum.replace(/\D/g, '');
  if (clean.startsWith('4')) return 'Visa';
  if (clean.startsWith('5') || clean.startsWith('2')) return 'Mastercard';
  if (clean.startsWith('3')) return 'Amex';
  if (clean.startsWith('6')) return 'Discover';
  return 'Unknown';
}
