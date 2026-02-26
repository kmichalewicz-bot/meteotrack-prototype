'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  { href: '/inventory', label: 'Przeglad' },
  { href: '/inventory/movements', label: 'Ruchy' },
  { href: '/inventory/fuel', label: 'Paliwo' },
  { href: '/inventory/invoices', label: 'Faktury' },
  { href: '/inventory/add', label: 'Dodaj' },
];

export function InventoryNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 border-b border-soil-100 -mx-1 px-1">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-4 py-2.5 text-sm font-body font-medium transition-colors border-b-2 -mb-px ${
              isActive
                ? 'border-field-700 text-field-800'
                : 'border-transparent text-soil-500 hover:text-soil-700 hover:border-soil-300'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
