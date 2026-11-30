import type { Scenario } from "@/lib/scenarios";

/** Cartoon backdrops behind the character. Decorative only. */
export default function Scene({ scene }: { scene: Scenario["scene"] }) {
  if (scene === "living-room") {
    return (
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="800" height="500" fill="#fde7b0" />
        <rect y="0" width="800" height="40" fill="#f9d48a" />
        {[...Array(12)].map((_, i) => (
          <path key={i} d={`M ${i * 70 + 10} 0 q 15 20 30 0`} stroke="#f2b95b" strokeWidth="4" fill="none" />
        ))}
        {/* family photo frame */}
        <rect x="70" y="80" width="120" height="90" rx="6" fill="#fff7e6" stroke="#1c1917" strokeWidth="5" />
        <circle cx="110" cy="120" r="14" fill="#e3a873" stroke="#1c1917" strokeWidth="3" />
        <circle cx="150" cy="120" r="14" fill="#d99a6c" stroke="#1c1917" strokeWidth="3" />
        <path d="M 92 160 Q 130 136 168 160" fill="#9f1239" stroke="#1c1917" strokeWidth="3" />
        {/* wall clock */}
        <circle cx="680" cy="110" r="42" fill="#fff" stroke="#1c1917" strokeWidth="5" />
        <path d="M 680 110 L 680 84 M 680 110 L 698 118" stroke="#1c1917" strokeWidth="5" strokeLinecap="round" />
        {/* sofa */}
        <rect x="120" y="330" width="560" height="120" rx="40" fill="#b45309" stroke="#1c1917" strokeWidth="6" />
        <rect x="90" y="360" width="80" height="120" rx="30" fill="#92400e" stroke="#1c1917" strokeWidth="6" />
        <rect x="630" y="360" width="80" height="120" rx="30" fill="#92400e" stroke="#1c1917" strokeWidth="6" />
        <rect y="460" width="800" height="40" fill="#a16207" />
      </svg>
    );
  }
  if (scene === "office") {
    return (
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="800" height="500" fill="#dbeafe" />
        <rect x="60" y="70" width="230" height="140" rx="6" fill="#fff" stroke="#1c1917" strokeWidth="5" />
        <text x="80" y="115" fontSize="24" fontWeight="800" fill="#2563eb" fontFamily="sans-serif">Q3 SYNERGY</text>
        <path d="M 80 175 L 130 150 L 170 165 L 260 110" stroke="#dc2626" strokeWidth="5" fill="none" />
        <rect x="580" y="60" width="150" height="110" rx="6" fill="#fef9c3" stroke="#1c1917" strokeWidth="5" />
        <text x="596" y="105" fontSize="20" fontWeight="800" fill="#1c1917" fontFamily="sans-serif">WE&apos;RE A</text>
        <text x="596" y="135" fontSize="20" fontWeight="800" fill="#1c1917" fontFamily="sans-serif">FAMILY ❤</text>
        <path d="M 700 380 q -30 -60 0 -110 q 30 50 0 110" fill="#16a34a" stroke="#1c1917" strokeWidth="4" />
        <rect x="680" y="380" width="40" height="50" fill="#b45309" stroke="#1c1917" strokeWidth="4" />
        <rect y="430" width="800" height="70" fill="#93c5fd" stroke="#1c1917" strokeWidth="5" />
      </svg>
    );
  }
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="800" height="500" fill="#1e1b4b" />
      {[...Array(8)].map((_, i) => (
        <circle key={i} cx={(i * 113) % 800} cy={(i * 71) % 500} r={60 + (i % 3) * 30} fill="#312e81" opacity="0.6" />
      ))}
      <rect x="20" y="20" width="160" height="34" rx="17" fill="#ef4444" />
      <text x="48" y="44" fontSize="18" fontWeight="800" fill="#fff" fontFamily="sans-serif">● REC</text>
    </svg>
  );
}
