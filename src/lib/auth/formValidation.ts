export function isValidAuthEmail(email: string): boolean {
  const value = email.trim();

  return (
    value.length <= 254 &&
    !value.includes("/") &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}