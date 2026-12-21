import { supabase } from "./supabase";

export async function validateSession(request: Request): Promise<boolean> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }

  const token = authHeader.slice(7).trim();
  if (!token || token.length < 10) {
    return false;
  }

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) {
      return false;
    }

    // Optional admin email allowlist (set ADMIN_EMAILS="admin@example.com,owner@example.com")
    const allowedRaw = process.env.ADMIN_EMAILS;
    if (allowedRaw && allowedRaw.trim() !== "") {
      const allowedEmails = allowedRaw
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
      const userEmail = (user.email || "").toLowerCase();
      if (!userEmail || !allowedEmails.includes(userEmail)) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}
