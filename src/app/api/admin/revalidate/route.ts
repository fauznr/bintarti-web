import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { validateSession } from "../../../../utils/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    revalidatePath("/", "layout");

    return NextResponse.json({
      success: true,
      message: "Cache situs berhasil dibersihkan.",
    });
  } catch (error: any) {
    console.error("Revalidation error:", error);
    return NextResponse.json(
      { error: "Gagal membersihkan cache", details: error.message },
      { status: 500 }
    );
  }
}
