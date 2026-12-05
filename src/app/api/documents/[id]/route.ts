import { getUser } from "@/lib/auth";
import { getDocumentFile } from "@/lib/cases";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (user.practiceRequiresMfa && !user.mfaEnabled) return new Response("Set up two-factor sign-in first", { status: 403 });
  const { id } = await ctx.params;
  const file = await getDocumentFile(user, id);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": `inline; filename="${file.filename.replace(/"/g, "")}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
