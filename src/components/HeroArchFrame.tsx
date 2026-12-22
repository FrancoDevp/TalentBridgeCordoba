import { Link2 } from 'lucide-react';

/**
 * Crisp inline vector flags matching the Córdoba ↔ Global Bridge motif:
 * Left: Córdoba flag (crimson / ivory with Jesuit sun / gold-amber accent)
 * Middle: Delicate golden link icon
 * Right: Global flag (royal/Oxford blue with crisp white globe)
 */
export function CordobaGlobalFlags() {
  return (
    <span className="inline-flex items-center gap-1.5 align-middle" aria-hidden="true">
      {/* Bandera de Córdoba */}
      <svg
        width="26"
        height="18"
        viewBox="0 0 26 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="rounded-[3px] shadow-xs ring-1 ring-black/10 dark:ring-white/15 shrink-0"
      >
        <rect width="26" height="6" fill="#C62828" />
        <rect y="6" width="26" height="6" fill="#FAF8F3" />
        <rect y="12" width="26" height="6" fill="#E6A82E" />
        {/* Sol jesuítico central */}
        <circle cx="13" cy="9" r="2.3" fill="#D4952A" />
        <circle cx="13" cy="9" r="1.2" fill="#F7D37A" />
      </svg>

      {/* Enlace puente */}
      <Link2 className="h-3.5 w-3.5 text-gold -rotate-45 shrink-0" />

      {/* Bandera Global */}
      <svg
        width="26"
        height="18"
        viewBox="0 0 26 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="rounded-[3px] shadow-xs ring-1 ring-black/10 dark:ring-white/15 shrink-0"
      >
        <rect width="26" height="18" fill="#1D4486" />
        <circle cx="13" cy="9" r="5" stroke="#FAF8F3" strokeWidth="1.05" />
        <ellipse cx="13" cy="9" rx="2.4" ry="5" stroke="#FAF8F3" strokeWidth="0.9" />
        <line x1="8" y1="9" x2="18" y2="9" stroke="#FAF8F3" strokeWidth="0.9" />
        <path d="M9.2 6.5C11.5 7.4 14.5 7.4 16.8 6.5" stroke="#FAF8F3" strokeWidth="0.8" />
        <path d="M9.2 11.5C11.5 10.6 14.5 10.6 16.8 11.5" stroke="#FAF8F3" strokeWidth="0.8" />
      </svg>
    </span>
  );
}

/**
 * Ornate Neoclassical / Colonial Architectural Portico Frame surrounding the Hero photo.
 * Pure SVG line-art in warm gold/sandstone tones that adapts seamlessly to Light & Dark modes.
 */
export function HeroArchFrame({
  imageSrc,
  imageAlt,
}: {
  imageSrc: string;
  imageAlt: string;
}) {
  return (
    <div className="relative w-full select-none">
      {/* Subtle warm radial ambient glow behind the arch to give life & depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full opacity-60 blur-3xl dark:opacity-35"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(211, 166, 86, 0.26), rgba(20, 43, 77, 0.04) 65%, transparent 80%)',
        }}
      />

      {/* Full SVG Architectural Portico + Masked Arched Image */}
      <svg
        viewBox="0 0 760 480"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-auto drop-shadow-[0_14px_32px_rgba(19,37,64,0.12)] dark:drop-shadow-[0_18px_38px_rgba(0,0,0,0.45)]"
        role="img"
        aria-label={imageAlt}
      >
        <defs>
          {/* Grand semicircular-elliptical arch window clip path */}
          <clipPath id="heroArchWindowClip">
            <path d="M 96 444 L 96 244 C 96 106, 224 44, 380 44 C 536 44, 664 106, 664 244 L 664 444 Z" />
          </clipPath>
          <linearGradient id="archPhotoShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#132540" stopOpacity="0.06" />
            <stop offset="72%" stopColor="#132540" stopOpacity="0.0" />
            <stop offset="100%" stopColor="#0B1422" stopOpacity="0.34" />
          </linearGradient>
        </defs>

        {/* === ARCHITECTURAL PORTICO LINE-ART (Adapts cleanly to Light ivory & Dark Oxford surfaces) === */}
        <g className="stroke-[#B08236]/85 dark:stroke-[#D7AD61]/75" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Top Stepped Cornice / Entablature */}
          <rect x="34" y="18" width="692" height="10" rx="1" className="fill-surface/92 dark:fill-[#0D1829]/55" />
          <line x1="42" y1="28" x2="718" y2="28" />
          <rect x="46" y="28" width="668" height="11" className="fill-surface/82 dark:fill-[#0D1829]/45" />
          <line x1="54" y1="39" x2="706" y2="39" />
          {/* Left & Right Capital Brackets */}
          <path d="M 46 39 L 54 49 L 86 49 L 86 39" className="fill-surface/78 dark:fill-[#0D1829]/40" />
          <path d="M 714 39 L 706 49 L 674 49 L 674 39" className="fill-surface/78 dark:fill-[#0D1829]/40" />

          {/* Left Pilaster / Fluted Column */}
          <rect x="54" y="49" width="32" height="395" className="fill-surface/82 dark:fill-[#0D1829]/45" />
          <line x1="63" y1="62" x2="63" y2="432" strokeOpacity="0.65" />
          <line x1="77" y1="62" x2="77" y2="432" strokeOpacity="0.65" />
          {/* Left Column Base Plinth */}
          <rect x="44" y="444" width="52" height="10" rx="1" className="fill-surface/92 dark:fill-[#0D1829]/55" />
          <rect x="36" y="454" width="68" height="8" rx="1" className="fill-surface/95 dark:fill-[#0D1829]/60" />

          {/* Right Pilaster / Fluted Column */}
          <rect x="674" y="49" width="32" height="395" className="fill-surface/82 dark:fill-[#0D1829]/45" />
          <line x1="683" y1="62" x2="683" y2="432" strokeOpacity="0.65" />
          <line x1="697" y1="62" x2="697" y2="432" strokeOpacity="0.65" />
          {/* Right Column Base Plinth */}
          <rect x="664" y="444" width="52" height="10" rx="1" className="fill-surface/92 dark:fill-[#0D1829]/55" />
          <rect x="656" y="454" width="68" height="8" rx="1" className="fill-surface/95 dark:fill-[#0D1829]/60" />

          {/* Ornate Spandrel Blind Arches (Top-Left Corner) */}
          <path d="M 96 154 L 96 64 C 96 54, 114 54, 114 64 L 114 132" strokeOpacity="0.7" />
          <path d="M 122 126 L 122 66 C 122 56, 146 56, 146 66 L 146 105" strokeOpacity="0.7" />
          <path d="M 154 100 L 154 68 C 154 58, 182 58, 182 68 L 182 84" strokeOpacity="0.6" />
          <circle cx="134" cy="84" r="5" strokeOpacity="0.55" />

          {/* Ornate Spandrel Blind Arches (Top-Right Corner) */}
          <path d="M 664 154 L 664 64 C 664 54, 646 54, 646 64 L 646 132" strokeOpacity="0.7" />
          <path d="M 638 126 L 638 66 C 638 56, 614 56, 614 66 L 614 105" strokeOpacity="0.7" />
          <path d="M 606 100 L 606 68 C 606 58, 578 58, 578 68 L 578 84" strokeOpacity="0.6" />
          <circle cx="626" cy="84" r="5" strokeOpacity="0.55" />

          {/* Outer Molding Curve around the Grand Arch */}
          <path
            d="M 88 444 L 88 244 C 88 99, 220 35, 380 35 C 540 35, 672 99, 672 244 L 672 444"
            strokeWidth="1.6"
          />
          {/* Bottom Floor Sill connecting both plinths */}
          <line x1="96" y1="454" x2="664" y2="454" strokeOpacity="0.6" />
          <line x1="36" y1="462" x2="724" y2="462" strokeOpacity="0.4" />
        </g>

        {/* === PHOTO INSIDE THE GRAND ARCH === */}
        <g clipPath="url(#heroArchWindowClip)">
          <image
            href={imageSrc}
            x="92"
            y="40"
            width="576"
            height="408"
            preserveAspectRatio="xMidYMid slice"
          />
          <rect x="92" y="40" width="576" height="408" fill="url(#archPhotoShade)" />
        </g>

        {/* Inner Crisp Gold-Border Rim around the Arch Opening */}
        <path
          d="M 96 444 L 96 244 C 96 106, 224 44, 380 44 C 536 44, 664 106, 664 244 L 664 444 Z"
          className="stroke-[#B08236] dark:stroke-[#D7AD61]/90"
          strokeWidth="2"
          fill="none"
        />
      </svg>
    </div>
  );
}
