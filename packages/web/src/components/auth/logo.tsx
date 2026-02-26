'use client';

interface LogoProps { size?: 'sm' | 'md' | 'lg'; showTagline?: boolean; }
const sizeMap = { sm: 'text-xl', md: 'text-3xl', lg: 'text-4xl' };

export function Logo({ size = 'md', showTagline = true }: LogoProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <h1 className={`font-display ${sizeMap[size]} text-soil-900 tracking-tight`}>
        Meteo<span className="text-field-700">track</span>
      </h1>
      {showTagline && <p className="text-soil-400 text-sm font-body tracking-wide">Soil Intelligence Platform</p>}
    </div>
  );
}
