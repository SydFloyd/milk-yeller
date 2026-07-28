const displayDate = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(value: string, compact = false) {
  return (compact ? shortDate : displayDate).format(new Date(`${value}T00:00:00Z`));
}

export function readingTime(source: string) {
  const words = source
    .replace(/<[^>]+>/g, " ")
    .replace(/[#_*>\-[\]()`]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(1, Math.ceil(words / 220));
}
