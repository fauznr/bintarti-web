import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { validateSession } from "../../../../../utils/auth";
import { getSupabaseAdmin } from "../../../../../utils/supabaseAdmin";
import {
  CATALOG_DEMO_THEMES,
  CATALOG_DEMO_THEME_MAP,
} from "../../../../../utils/catalogDemoMusic";

export const dynamic = "force-dynamic";

function extractLayoutMusic(layoutConfig: unknown): string {
  if (!layoutConfig) return "";
  try {
    const obj =
      typeof layoutConfig === "string" ? JSON.parse(layoutConfig) : layoutConfig;
    if (obj && typeof obj === "object") {
      const m = (obj as any)?.global?.musicUrl;
      if (typeof m === "string" && m.trim()) return m.trim();
    }
  } catch {
    // ignore invalid JSON
  }
  return "";
}

function patchLayoutConfigMusic(layoutConfig: unknown, musicUrl: string): Record<string, any> | null {
  let obj: Record<string, any> = {};
  if (layoutConfig) {
    try {
      const parsed =
        typeof layoutConfig === "string" ? JSON.parse(layoutConfig) : layoutConfig;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        obj = parsed;
      }
    } catch {
      obj = {};
    }
  }

  if (musicUrl) {
    return {
      ...obj,
      global: {
        ...(obj.global && typeof obj.global === "object" ? obj.global : {}),
        musicUrl,
      },
    };
  }

  // Clearing override: remove global.musicUrl if present, keep rest of layout_config intact
  if (obj.global && typeof obj.global === "object" && "musicUrl" in obj.global) {
    const { musicUrl: _removed, ...restGlobal } = obj.global;
    return {
      ...obj,
      global: restGlobal,
    };
  }
  return Object.keys(obj).length > 0 ? obj : null;
}

// GET /api/admin/music/defaults — Fetch current demo music settings for all 26 official catalog themes
export async function GET(req: NextRequest) {
  if (!(await validateSession(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const ids = CATALOG_DEMO_THEMES.map((t) => t.id);
    const { data, error } = await supabase
      .from("invitations")
      .select("id, music, layout_config")
      .in("id", ids);

    if (error) throw error;

    const rowMap = new Map<string, { music?: string | null; layout_config?: any }>();
    (data || []).forEach((row: any) => {
      if (row?.id) rowMap.set(row.id, row);
    });

    const items = CATALOG_DEMO_THEMES.map((spec) => {
      const row = rowMap.get(spec.id);
      const colMusic = typeof row?.music === "string" ? row.music.trim() : "";
      const layoutMusic = extractLayoutMusic(row?.layout_config);
      const customMusic = colMusic || layoutMusic;

      return {
        id: spec.id,
        name: spec.name,
        category: spec.category,
        demoUrl: spec.demoUrl,
        defaultMusic: spec.defaultMusic,
        customMusic,
        activeMusic: customMusic || spec.defaultMusic,
        isCustom: Boolean(customMusic),
      };
    });

    return NextResponse.json({ items });
  } catch (error: any) {
    console.error("GET /api/admin/music/defaults error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memuat pengaturan lagu bawaan katalog." },
      { status: 500 }
    );
  }
}

// PUT /api/admin/music/defaults — Update default demo music for one or multiple catalog themes
export async function PUT(req: NextRequest) {
  if (!(await validateSession(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawIds: string[] = Array.isArray(body?.themeIds)
      ? body.themeIds.map((x: unknown) => String(x || "").trim())
      : body?.themeId
      ? [String(body.themeId).trim()]
      : [];

    const validIds = Array.from(
      new Set(rawIds.filter((id) => CATALOG_DEMO_THEME_MAP.has(id)))
    );

    if (validIds.length === 0) {
      return NextResponse.json(
        { error: "ID tema katalog tidak valid." },
        { status: 400 }
      );
    }

    const cleanMusicUrl = String(body?.musicUrl || "").trim();

    const supabase = getSupabaseAdmin();
    const { data: existingRows, error: fetchErr } = await supabase
      .from("invitations")
      .select("id, full_name, layout_config")
      .in("id", validIds);

    if (fetchErr) throw fetchErr;

    const existingMap = new Map<string, any>();
    (existingRows || []).forEach((r: any) => {
      if (r?.id) existingMap.set(r.id, r);
    });

    for (const themeId of validIds) {
      const spec = CATALOG_DEMO_THEME_MAP.get(themeId)!;
      const existing = existingMap.get(themeId);
      const isDesignerTheme = spec.category !== "Wedding";

      if (existing) {
        const updatePayload: Record<string, any> = {
          music: cleanMusicUrl || "",
        };
        if (isDesignerTheme) {
          updatePayload.layout_config = patchLayoutConfigMusic(
            existing.layout_config,
            cleanMusicUrl
          );
        }
        const { error: updErr } = await supabase
          .from("invitations")
          .update(updatePayload)
          .eq("id", themeId);
        if (updErr) throw updErr;
      } else {
        const insertPayload: Record<string, any> = {
          id: themeId,
          type: spec.category,
          theme: spec.name,
          full_name: `Tema Template ${spec.name}`,
          nickname: "",
          parents_name: "",
          whatsapp: "0000000000",
          shopee_order: "",
          event_date: "",
          event_time: "",
          event_location: "",
          maps_link: "",
          video_link: "",
          receptionist_pin: "",
          status: "Selesai",
          music: cleanMusicUrl || "",
          link_undangan: `https://bintarti.store/${themeId}`,
          link_tamu: `https://bintarti.store/${themeId}?to=`,
          is_pro: true,
        };
        if (isDesignerTheme && cleanMusicUrl) {
          insertPayload.layout_config = { global: { musicUrl: cleanMusicUrl } };
        }
        const { error: insErr } = await supabase
          .from("invitations")
          .insert(insertPayload);
        if (insErr) throw insErr;
      }

      try {
        revalidatePath(`/sandbox-tema/${themeId}`);
        revalidatePath(`/${themeId}`);
      } catch {
        // ignore revalidation issues
      }
    }

    return NextResponse.json({
      success: true,
      updatedIds: validIds,
      musicUrl: cleanMusicUrl,
    });
  } catch (error: any) {
    console.error("PUT /api/admin/music/defaults error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal menyimpan lagu bawaan katalog." },
      { status: 500 }
    );
  }
}
