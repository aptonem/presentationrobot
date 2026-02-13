const TTL_REGEX = /^(\d+)([smhd])$/;

const UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000
};

export function ttlToMs(value: string): number {
  const matched = value.match(TTL_REGEX);
  if (!matched) {
    throw new Error(`Invalid ttl value: ${value}`);
  }
  const amount = Number(matched[1] ?? "0");
  const unit = matched[2];
  if (!unit || !(unit in UNIT_MS)) {
    throw new Error(`Invalid ttl unit: ${value}`);
  }
  return amount * UNIT_MS[unit];
}
