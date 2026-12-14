// Private files linked from /hq (scripts, decks). They live in the private
// Supabase bucket "hq-files"; this route sits under /hq so the admin password
// gate in middleware covers it, then hands back a short-lived download link.
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const FILES: Record<string, { object: string; downloadAs: string }> = {
  "mba-webinar-script": { object: "mba-webinar-script.docx", downloadAs: "MBA for CPG Webinar - Script.docx" },
  "mba-webinar-slides": { object: "mba-webinar-slides.pptx", downloadAs: "MBA for CPG Webinar - Slides.pptx" },
};

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const file = FILES[slug];
  const supabase = getSupabaseAdmin();
  if (!file || !supabase) return NextResponse.json({ error: "not found" }, { status: 404 });
  const { data, error } = await supabase.storage
    .from("hq-files")
    .createSignedUrl(file.object, 120, { download: file.downloadAs });
  if (error || !data?.signedUrl) return NextResponse.json({ error: "file unavailable" }, { status: 502 });
  return NextResponse.redirect(data.signedUrl);
}
