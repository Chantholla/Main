import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET as string;

export function proxy(request: NextRequest) {
  const token = request.cookies.get("plenty_session")?.value;
  let authenticated = false;
  if (token) {
    try {
      jwt.verify(token, SECRET);
      authenticated = true;
    } catch {
      authenticated = false;
    }
  }
  if (!authenticated) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
