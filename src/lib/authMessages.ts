/**
 * Turns Supabase Auth errors into short, plain-language messages.
 * Unknown errors fall back to whatever Supabase reported.
 */
export function authErrorMessage(message: string, fallback: string): string {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials") || normalized.includes("invalid_grant")) {
    return "Incorrect email or password. Please try again.";
  }
  if (normalized.includes("email not confirmed")) {
    return "This email address has not been confirmed yet. Check your inbox for the confirmation email.";
  }
  if (
    normalized.includes("rate limit") ||
    normalized.includes("too many requests") ||
    normalized.includes("security purposes")
  ) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  if (
    normalized.includes("failed to fetch") ||
    normalized.includes("networkerror") ||
    normalized.includes("network request failed")
  ) {
    return "Could not reach the server. Check your internet connection and try again.";
  }
  if (normalized.includes("user not found")) {
    return "No account uses that email address.";
  }

  return message || fallback;
}
