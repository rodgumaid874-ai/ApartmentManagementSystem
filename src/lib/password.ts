export const PASSWORD_MIN_LENGTH = 8;

/** Returns a plain-language problem with the new password, or null when valid. */
export function validateNewPassword(password: string, confirmation: string): string | null {
  if (!password) return "Enter a new password.";
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Include at least one letter and one number.";
  }
  if (password !== confirmation) {
    return "The two passwords do not match.";
  }
  return null;
}
