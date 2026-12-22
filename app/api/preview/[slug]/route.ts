import { getPreview } from "../../../catalog.server";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  try {
    const pages = await getPreview(slug);
    if (!pages?.length)
      return Response.json(
        { error: "미리 읽기를 제공하지 않는 책입니다." },
        { status: 404 },
      );
    return Response.json(
      { pages },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "잠시 후 다시 시도해 주세요." },
      { status: 503 },
    );
  }
}
