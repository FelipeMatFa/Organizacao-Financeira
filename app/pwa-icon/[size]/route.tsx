import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { size: string } }
) {
  const rawSize = Number(params.size);
  const size = rawSize === 512 ? 512 : 192;
  const isMaskable = request.nextUrl.searchParams.get("maskable") === "1";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: isMaskable
            ? "linear-gradient(135deg, #8b7cff 0%, #4f45bd 100%)"
            : "#0c1018",
          padding: isMaskable ? "18%" : "0%",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: isMaskable ? "24%" : "22%",
            background: "linear-gradient(135deg, #8b7cff 0%, #4f45bd 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            fontSize: Math.round(size * 0.42),
            fontWeight: 800,
            fontFamily: "sans-serif",
            letterSpacing: "-2px",
          }}
        >
          MF
        </div>
      </div>
    ),
    {
      width: size,
      height: size,
    }
  );
}