import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET(
  _request: Request,
  { params }: { params: { size: string } }
) {
  const size = params.size === "512" ? 512 : 192;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #8b7cff 0%, #4f45bd 100%)",
          color: "white",
          fontSize: Math.round(size * 0.42),
          fontWeight: 800,
          fontFamily: "sans-serif",
        }}
      >
        MF
      </div>
    ),
    { width: size, height: size }
  );
}