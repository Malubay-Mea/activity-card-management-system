interface OfficerHeroBannerProps {
  userName?: string;
}

export function OfficerHeroBanner({ userName = 'Admin' }: OfficerHeroBannerProps) {
  return (
    <div className="relative rounded-3xl overflow-hidden shadow-lg border border-[#e8dbc5] min-h-[160px] sm:min-h-[190px] flex items-center px-6 sm:px-10 bg-[#3b080d]">
      {/* Background seal image from uploaded file */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-85"
        style={{
          backgroundImage: "url('/officer-hero-bg.jpg')",
        }}
      />
      {/* Warm crimson gradient overlay ensuring text is crisp, clear and readable */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#42090e]/95 via-[#5c0e14]/80 to-transparent" />

      {/* Decorative ambient lighting */}
      <div className="absolute -top-10 right-20 w-72 h-72 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 py-6">
        <h2 className="text-white text-lg sm:text-xl font-medium tracking-wide">
          Welcome back,
        </h2>
        <div className="mt-1">
          <span className="text-3xl sm:text-4xl lg:text-5xl font-black text-amber-400 tracking-tight font-sans block">
            {userName}
          </span>
          {/* Golden underline accent matching screenshot */}
          <div className="w-16 sm:w-24 h-1 bg-amber-400 rounded-full mt-2" />
        </div>
      </div>
    </div>
  );
}
