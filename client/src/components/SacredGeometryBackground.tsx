export default function SacredGeometryBackground() {
  return (
    <>
      {/* SVG Pattern */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-none opacity-30"
        viewBox="0 0 1200 1200"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="goldenGrid" x="60" y="60" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#D4AF37" strokeWidth="0.5" opacity="0.3" />
          </pattern>
        </defs>

        {/* Golden Ratio Spiral */}
        <g stroke="#D4AF37" strokeWidth="1.5" fill="none" opacity="0.4">
          {/* Fibonacci spiral approximation using golden ratio */}
          <path d="M 600 600 Q 650 550 700 600 Q 700 700 600 700 Q 450 700 450 550 Q 450 350 650 350 Q 950 350 950 650 Q 950 1050 550 1050 Q 50 1050 50 550 Q 50 50 600 50" />
        </g>

        {/* Intersecting Circles */}
        <g stroke="#D4AF37" strokeWidth="1.5" fill="none" opacity="0.35">
          {/* Center circle */}
          <circle cx="600" cy="600" r="200" />
          
          {/* Six circles around center (sacred geometry) */}
          <circle cx="600" cy="400" r="200" />
          <circle cx="600" cy="800" r="200" />
          <circle cx="400" cy="600" r="200" />
          <circle cx="800" cy="600" r="200" />
          <circle cx="735" cy="465" r="200" />
          <circle cx="465" cy="735" r="200" />
        </g>

        {/* Vesica Piscis Pattern */}
        <g stroke="#D4AF37" strokeWidth="1" fill="none" opacity="0.25">
          <path d="M 300 300 A 200 200 0 0 1 500 300 A 200 200 0 0 1 300 300" />
          <path d="M 700 300 A 200 200 0 0 1 900 300 A 200 200 0 0 1 700 300" />
          <path d="M 300 900 A 200 200 0 0 1 500 900 A 200 200 0 0 1 300 900" />
          <path d="M 700 900 A 200 200 0 0 1 900 900 A 200 200 0 0 1 700 900" />
        </g>

        {/* Grid Pattern */}
        <rect width="1200" height="1200" fill="url(#goldenGrid)" />

        {/* Subtle decorative lines */}
        <g stroke="#D4AF37" strokeWidth="0.5" opacity="0.2">
          <line x1="600" y1="0" x2="600" y2="1200" />
          <line x1="0" y1="600" x2="1200" y2="600" />
          <line x1="0" y1="0" x2="1200" y2="1200" />
          <line x1="1200" y1="0" x2="0" y2="1200" />
        </g>
      </svg>

      {/* Solid Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 pointer-events-none" />
    </>
  );
}
