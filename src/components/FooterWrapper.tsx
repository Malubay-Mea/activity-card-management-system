'use client';

import { usePathname } from 'next/navigation';

export function FooterWrapper() {
  const pathname = usePathname();
  if (pathname.startsWith('/officer') || pathname.startsWith('/student')) return null;

  return (
    <footer className="border-t bg-white py-3 px-4 text-center text-[11px] sm:text-xs text-slate-500">
      Tagoloan Community College &bull; Supreme Student Council &bull; Vincit Omnia Veritas 2003
    </footer>
  );
}
