"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
  darkColor?: string;
  lightColor?: string;
}

export function QrCodeDisplay({
  value,
  size = 200,
  className = "",
  alt = "QR Code",
  darkColor = "#14100E",
  lightColor = "#FFFFFF",
}: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!value) {
      return;
    }

    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: darkColor,
        light: lightColor,
      },
    })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url);
          setError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [value, size, darkColor, lightColor]);

  if (!value || error) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-border bg-secondary/40 text-xs text-muted-foreground ${className}`}
        style={{ width: size, height: size }}
      >
        Unable to generate QR
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className={`animate-pulse rounded-xl bg-secondary/60 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      width={size}
      height={size}
      className={`rounded-xl border border-border/60 bg-white shadow-sm ${className}`}
    />
  );
}
