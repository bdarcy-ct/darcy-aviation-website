/** A small high-wing trainer towing a red banner across the hero. Decorative only. */
export default function BannerPlane({ text = 'GIVE THE GIFT OF FLIGHT' }: { text?: string }) {
  return (
    <div className="banner-plane" aria-hidden="true">
      <svg viewBox="0 0 474 62" className="h-auto w-[240px] sm:w-[340px] lg:w-[400px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]">
        <defs>
          <linearGradient id="bannerCloth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e0213f" />
            <stop offset="1" stopColor="#b10e28" />
          </linearGradient>
        </defs>

        {/* Tow rope and bridle */}
        <path d="M300 14L324 31 300 48M324 31L362 31.5" fill="none" stroke="#e8eef6" strokeWidth="1" opacity="0.8" />

        {/* Banner */}
        <g className="banner-cloth">
          <path d="M300 14H16l13 17-13 17h284z" fill="url(#bannerCloth)" />
          <path d="M295 18.5H26.5l9.5 12.5-9.5 12.5H295z" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="5 4" opacity="0.5" />
          <text
            x="166"
            y="36.8"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Archivo, 'Instrument Sans', system-ui, sans-serif"
            fontWeight="800"
            fontSize="15.5"
            letterSpacing="2.6"
          >
            {text}
          </text>
        </g>

        {/* Airplane, flying right */}
        <g transform="translate(354 5)">
          <path d="M12 21L5 5h9l13 15z" fill="#f4f8fd" />
          <path d="M5 5h9l3.5 4H6.8z" fill="#d3122f" />
          <rect x="2.5" y="19.3" width="21" height="3.2" rx="1.6" fill="#dbe5f1" />
          <path d="M113 26c0-4.5-6-7.5-14-8.5L88 13.5H62L57 17l-31 2.5-17 1v2L27 26l31 5c14 2 34 2 47-.5 5-1 8-2.5 8-4.5z" fill="#f4f8fd" />
          <path d="M27 26l31 5c14 2 34 2 47-.5 3.6-.7 6.1-1.7 7.3-2.9-12 2.6-30 3.2-45.3 1.4z" fill="#c9d6e6" />
          <path d="M26 22.6l32 3c16 1.8 36 1.3 51-.9" fill="none" stroke="#d3122f" strokeWidth="2" strokeLinecap="round" />
          <path d="M64.5 15.5H86l6 5.2H61z" fill="#0c1828" opacity="0.88" />
          <path d="M76 15.5v5.2" stroke="#f4f8fd" strokeWidth="1.3" />
          <rect x="55" y="10" width="40" height="3.8" rx="1.9" fill="#ffffff" />
          <rect x="55" y="12.3" width="40" height="1.5" rx="0.75" fill="#c9d6e6" />
          <path d="M74 14l8 15.5" stroke="#dbe5f1" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M76 31l-4 8.5M100 30.5l1 9" stroke="#dbe5f1" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="72" cy="41" r="3.4" fill="#1b2738" />
          <circle cx="72" cy="41" r="1.2" fill="#dbe5f1" />
          <circle cx="101" cy="41" r="3" fill="#1b2738" />
          <circle cx="101" cy="41" r="1.1" fill="#dbe5f1" />
          <path d="M113 23.3l4.6 2.7-4.6 2.7z" fill="#d3122f" />
          <ellipse cx="118.3" cy="26" rx="1.3" ry="13.5" fill="#ffffff" opacity="0.38" />
        </g>
      </svg>
    </div>
  );
}
