/** 1.0.0 → 1.0.1 … 1.0.9 → 1.1.0 … 1.9.9 → 2.0.0 */
export function nextVersion(current) {
  const [major, minor, patch] = current.split('.').map(Number);
  if (patch < 9) return `${major}.${minor}.${patch + 1}`;
  if (minor < 9) return `${major}.${minor + 1}.0`;
  return `${major + 1}.0.0`;
}
