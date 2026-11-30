const allowedEmailDomains = new Set(["gmail.com", "yahoo.com", "outlook.com"]);
const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type RegistrationEmailIssue = "invalid" | "unsupported_domain" | null;

export function getRegistrationEmailIssue(email: string): RegistrationEmailIssue {
  const normalizedEmail = email.trim().toLowerCase();

  if (!emailFormat.test(normalizedEmail)) {
    return "invalid";
  }

  const domain = normalizedEmail.slice(normalizedEmail.lastIndexOf("@") + 1);
  return allowedEmailDomains.has(domain) ? null : "unsupported_domain";
}
