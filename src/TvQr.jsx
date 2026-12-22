import React, { useMemo } from "react";
import { encode } from "uqr";

// QR-Code mit der Adresse, über die sich das Handy mit diesem Fernseher verbindet
export default function TvQr({ url, size }) {
  const code = useMemo(() => {
    const { data, size: modules } = encode(url, { ecc: "M", border: 3 });
    const path = data
      .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
      .join("");
    return { modules, path };
  }, [url]);

  return (
    <svg
      role="img"
      aria-label="QR-Code zum Verbinden mit dem Handy"
      viewBox={`0 0 ${code.modules} ${code.modules}`}
      shapeRendering="crispEdges"
      style={{ width: size, height: size, borderRadius: 8, background: "#fff", flexShrink: 0 }}
    >
      <path d={code.path} fill="#000" />
    </svg>
  );
}
