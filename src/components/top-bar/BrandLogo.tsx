import Link from 'next/link';

interface BrandLogoProps {
  isOfficer: boolean;
  isStudent: boolean;
}

export function BrandLogo({ isOfficer, isStudent }: BrandLogoProps) {
  return (
    <Link
      href={isOfficer ? '/officer' : isStudent ? '/student' : '/login'}
      className="flex items-center gap-2 sm:gap-2.5 group min-w-0"
    >
      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#500b11] border-2 border-[#d49b27] flex items-center justify-center overflow-hidden shadow-md group-hover:scale-105 transition-transform shrink-0 p-0.5">
        <img
          src="/tcc-seal.png"
          alt="Tagoloan Community College"
          className="w-full h-full object-contain"
        />
      </div>
      <div className="flex flex-col justify-center min-w-0">
        <span className="font-extrabold text-xs sm:text-sm md:text-base text-[#500b11] leading-tight tracking-tight block truncate">
          Tagoloan Community College
        </span>
        <span className="text-[9px] sm:text-[11px] text-amber-800 font-bold uppercase tracking-wider leading-none mt-0.5 block truncate">
          ActiPass<span className="hidden sm:inline"> &bull; Activity Card &amp; Attendance</span>
        </span>
      </div>
    </Link>
  );
}
