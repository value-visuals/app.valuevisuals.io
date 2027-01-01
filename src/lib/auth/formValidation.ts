import { clientApiUrl } from "@/lib/clientApiUrl";

export function isValidAuthEmail(email: string): boolean {
  const value = email.trim();

  return (
    value.length <= 254 &&
    !value.includes("/") &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}

export class AuthValidationError extends Error {}

export async function verifySignin(
  email: string,
  turnstileToken: string
): Promise<void> {
  if (!isValidAuthEmail(email)) {
    throw new AuthValidationError(
      "Enter a valid email address."
    );
  }

  if (!turnstileToken) {
    throw new AuthValidationError(
      "Complete human verification first."
    );
  }

  let response: Response;

  try {
    response = await fetch(
      clientApiUrl("/api/auth/validate/signin"),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          turnstileToken,
        }),
        credentials: "omit",
        cache: "no-store",
      }
    );
  } catch {
    throw new AuthValidationError(
      "Human verification is temporarily unavailable."
    );
  }

  if (!response.ok) {
    throw new AuthValidationError(
      response.status === 429
        ? "Too many attempts. Try again later."
        : response.status === 400
          ? "Enter a valid email address."
          : response.status === 403
            ? "Human verification failed. Please try again."
            : "Human verification is temporarily unavailable."
    );
  }

  const payload = await response.json().catch(() => null);

  if (payload?.ok !== true) {
    throw new AuthValidationError(
      "Human verification is temporarily unavailable."
    );
  }
}