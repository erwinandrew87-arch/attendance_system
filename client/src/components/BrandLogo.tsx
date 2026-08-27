import { useState } from "react";

const BRAND_LOGO_SRC = "/manus-storage/puri-intergen-church-work-force_c67411a6.png";

interface BrandLogoProps {
  className?: string;
  imageClassName?: string;
  alt?: string;
}

export function BrandLogo({ className = "", imageClassName = "", alt = "Puri Intergen Church Work Force" }: BrandLogoProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`flex items-center justify-center overflow-hidden ${className}`} aria-label={alt}>
      {hasError ? (
        <span className="select-none text-lg font-black tracking-[-0.08em] text-slate-950" aria-hidden="true">PIC</span>
      ) : (
        <img
          src={BRAND_LOGO_SRC}
          alt={alt}
          className={imageClassName || "max-h-full w-full object-contain"}
          onError={() => setHasError(true)}
        />
      )}
    </div>
  );
}
