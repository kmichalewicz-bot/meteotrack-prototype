'use client';

export function AuthBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-gradient-to-br from-soil-100 via-field-50 to-harvest-100 opacity-60" />
      <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="topo" x="0" y="0" width="200" height="200" patternUnits="userSpaceOnUse">
            <path d="M 0 100 Q 50 60 100 100 T 200 100" fill="none" stroke="#2D1B0E" strokeWidth="1" />
            <path d="M 0 130 Q 50 90 100 130 T 200 130" fill="none" stroke="#2D1B0E" strokeWidth="0.8" />
            <path d="M 0 70 Q 50 30 100 70 T 200 70" fill="none" stroke="#2D1B0E" strokeWidth="0.6" />
            <path d="M 0 160 Q 50 120 100 160 T 200 160" fill="none" stroke="#2D1B0E" strokeWidth="0.5" />
            <path d="M 0 40 Q 50 10 100 40 T 200 40" fill="none" stroke="#2D1B0E" strokeWidth="0.4" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#topo)" />
      </svg>
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-soil-50 to-transparent" />
    </div>
  );
}
