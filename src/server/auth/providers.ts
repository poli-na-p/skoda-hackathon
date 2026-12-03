import { db } from "../db";
import { verifyPassword } from "./password";

/**
 * Auth is behind this interface so SSO can replace the dev login without
 * touching the rest of the app.
 */
export interface AuthProvider {
  id: string;
  /** Username + password providers return a user id, or null on failure. */
  authenticate?(username: string, password: string): Promise<string | null>;
  /** Redirect-based providers (SSO) return the URL to start sign-in. */
  startUrl?(redirectUri: string): string;
}

/** Simple dev login against seeded synthetic accounts. */
export const devProvider: AuthProvider = {
  id: "dev",
  async authenticate(username, password) {
    const user = await db.user.findUnique({ where: { username } });
    if (!user || !verifyPassword(password, user.passwordHash)) return null;
    return user.id;
  },
};

/**
 * Azure AD / Entra ID (OIDC) provider. Ready to wire up: set AUTH_PROVIDER=entra
 * and the ENTRA_* variables, then implement the callback that maps the
 * `oid` claim to User.ssoSubject. Not enabled in the hackathon build.
 */
export const entraProvider: AuthProvider = {
  id: "entra",
  startUrl(redirectUri) {
    const tenant = process.env.ENTRA_TENANT_ID ?? "common";
    const params = new URLSearchParams({
      client_id: process.env.ENTRA_CLIENT_ID ?? "",
      response_type: "code",
      redirect_uri: redirectUri,
      scope: "openid profile",
      response_mode: "query",
    });
    return `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize?${params}`;
  },
};

export function activeProvider(): AuthProvider {
  return process.env.AUTH_PROVIDER === "entra" ? entraProvider : devProvider;
}
