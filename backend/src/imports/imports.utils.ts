export function repairMojibakeText(value: string) {
  if (!value || !/[ÃÂ�]/.test(value)) {
    return value;
  }

  try {
    const repaired = Buffer.from(value, 'latin1').toString('utf8');
    if (repaired && repaired !== value) {
      return repaired;
    }
  } catch {
    // Keep the original text if the heuristic fails.
  }

  return value;
}
