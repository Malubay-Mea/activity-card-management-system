import { Users, Calendar, Check, QrCode } from 'lucide-react';

interface OfficerStatCardsProps {
  totalStudents?: number;
  totalActivities?: number;
  totalAttendanceRate?: number;
  generatedQRCodes?: number;
}

export function OfficerStatCards({
  totalStudents = 0,
  totalActivities = 0,
  totalAttendanceRate = 0,
  generatedQRCodes = 0,
}: OfficerStatCardsProps) {
  const cards = [
    {
      title: 'Total Students',
      value: totalStudents.toLocaleString(),
      icon: Users,
      badgeColor: 'bg-[#500b11] text-white',
    },
    {
      title: 'Total Activities',
      value: totalActivities.toString(),
      icon: Calendar,
      badgeColor: 'bg-[#d49b27] text-white',
    },
    {
      title: 'Total Attendance',
      value: `${totalAttendanceRate}%`,
      icon: Check,
      badgeColor: 'bg-[#500b11] text-white',
    },
    {
      title: 'Generated QR Codes',
      value: generatedQRCodes.toString(),
      icon: QrCode,
      badgeColor: 'bg-[#d49b27] text-white',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="bg-[#faf6ed] rounded-2xl border border-[#e8dbc5] p-5 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4"
          >
            {/* Circular badge */}
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 shadow-md ${card.badgeColor}`}
            >
              <Icon className="w-6 h-6 stroke-[2.2]" />
            </div>

            {/* Metrics */}
            <div>
              <span className="text-xs font-semibold text-slate-500 block leading-tight">
                {card.title}
              </span>
              <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight block mt-0.5">
                {card.value}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
