'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavItemProps { href: string; label: string; icon: React.ReactNode; badge?: string; disabled?: boolean; }

export function NavItem({ href, label, icon, badge, disabled }: NavItemProps) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + '/');
  if (disabled) return <div className="flex items-center gap-3 px-4 py-2.5 text-soil-400 cursor-not-allowed opacity-60"><div className="w-5 h-5">{icon}</div><span className="text-sm font-body">{label}</span></div>;
  return (
    <Link href={href} className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all relative ${isActive ? 'bg-field-50 text-field-800 font-medium border-l-[3px] border-field-700 pl-[13px]' : 'text-soil-600 hover:bg-soil-100 hover:text-soil-800'}`}>
      <div className="w-5 h-5">{icon}</div><span className="text-sm font-body">{label}</span>
      {badge && <span className="ml-auto text-[10px] font-medium bg-field-700 text-white px-1.5 py-0.5 rounded-full">{badge}</span>}
    </Link>
  );
}
