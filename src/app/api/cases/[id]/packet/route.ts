import { getUser } from "@/lib/auth";
import { getCase } from "@/lib/cases";
import { buildPacket } from "@/lib/packet";

export const maxDuration = 60;

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (user.practiceRequiresMfa && !user.mfaEnabled) return new Response("Set up two-factor sign-in first", { status: 403 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const c = await getCase(user, id);
  if (!c) return new Response("Not found", { status: 404 });
  const { filename, data } = await buildPacket(user, c);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
