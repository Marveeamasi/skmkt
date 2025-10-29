export function formatNumber(num: number): string {
  if (num < 1000) return num.toString();
  if (num < 1_000_000) {
    return (num / 1000).toFixed(num % 1000 === 0 ? 0 : 1) + "k";
  }
  if (num < 1_000_000_000) {
    return (num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1) + "M";
  }
  return (num / 1_000_000_000).toFixed(num % 1_000_000_000 === 0 ? 0 : 1) + "B";
}

export function readableNumber(num: number): string {
  // Check if the number has a decimal part
  const hasDecimal = num % 1 !== 0;

  // If decimal, keep 2 decimal places, else show integer with commas
  const formatted = hasDecimal
    ? num.toFixed(2) // keep 2 decimal places
    : num.toString(); // integer form

  // Add commas for thousands
  return formatted.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function truncateText(text: string, limit: number): string {
  if (text.length <= limit) return text;
  return text.substring(0, limit) + "..";
}

export function emailToName(email: string): string {
  if (!email) return "You are?";

  // Get the part before "@"
  const localPart = email.split("@")[0];

  // Replace dots/underscores/digits with spaces
  const base = localPart
    .replace(/[._-]+/g, " ")
    .replace(/\d+/g, "")
    .trim();

  // Capitalize each word
  const name = base
    .split(" ")
    .filter(Boolean)
    .map(
      (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(" ");

  // Fallback if empty
  return name || "User";
}
