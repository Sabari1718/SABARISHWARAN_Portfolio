import { errorResponse, json } from "@/lib/server/api";
import { getAdminAuth } from "@/lib/server/auth";

/** GET — who is signed in (and this session's CSRF token), or 401. */
export async function GET() {
  try {
    const auth = await getAdminAuth();
    if (!auth) return json({ error: "Not signed in." }, { status: 401 });
    return json({
      user: { name: auth.user.name, email: auth.user.email },
      csrfToken: auth.session.csrfToken,
      expiresAt: auth.session.expiresAt.toISOString(),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
