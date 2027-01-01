import React from 'react';
import { AppLanguage, HISPANIC_FLAG_PATH, LANGUAGE_MAP } from '../i18n/languages';

interface FlagIconProps {
  code: AppLanguage;
  className?: string;
}

/**
 * Crisp cross-platform flags: uses the user-supplied Hispanic flag image for Español
 * and lightweight inline SVG flags for the remaining languages (no emoji fallback issues).
 */
export const FlagIcon: React.FC<FlagIconProps> = ({ code, className = 'w-5 h-3.5' }) => {
  const label = LANGUAGE_MAP[code].label;

  if (code === 'es') {
    return (
      <img
        src={HISPANIC_FLAG_PATH}
        alt={label}
        className={`${className} object-cover rounded-[6px] border border-black/30 bg-white shrink-0`}
        draggable={false}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 30 20"
      aria-label={label}
      role="img"
      className={`${className} rounded-[6px] border border-black/30 shrink-0 block`}
    >
      {code === 'en' && (
        <>
          <rect width="30" height="20" fill="#012169" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="2" />
          <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.5" />
        </>
      )}

      {code === 'nl' && (
        <>
          <rect width="30" height="6.67" fill="#AE1C28" />
          <rect y="6.67" width="30" height="6.67" fill="#FFFFFF" />
          <rect y="13.33" width="30" height="6.67" fill="#21468B" />
        </>
      )}

      {code === 'ko' && (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <g transform="translate(15 10) rotate(-33.7)">
            <path d="M-4.6,0 A4.6,4.6 0 0 1 4.6,0 Z" fill="#CD2E3A" />
            <path d="M4.6,0 A4.6,4.6 0 0 1 -4.6,0 Z" fill="#0047A0" />
            <circle cx="-2.3" cy="0" r="2.3" fill="#CD2E3A" />
            <circle cx="2.3" cy="0" r="2.3" fill="#0047A0" />
          </g>
          <g stroke="#000000" strokeWidth="0.95" strokeLinecap="butt">
            <line x1="6.4" y1="5.6" x2="9.4" y2="3.6" />
            <line x1="7.3" y1="7.0" x2="10.3" y2="5.0" />
            <line x1="8.2" y1="8.4" x2="11.2" y2="6.4" />
            <line x1="20.6" y1="3.6" x2="23.6" y2="5.6" />
            <line x1="19.7" y1="5.0" x2="22.7" y2="7.0" />
            <line x1="18.8" y1="6.4" x2="21.8" y2="8.4" />
            <line x1="6.4" y1="14.4" x2="9.4" y2="16.4" />
            <line x1="7.3" y1="13.0" x2="10.3" y2="15.0" />
            <line x1="8.2" y1="11.6" x2="11.2" y2="13.6" />
            <line x1="20.6" y1="16.4" x2="23.6" y2="14.4" />
            <line x1="19.7" y1="15.0" x2="22.7" y2="13.0" />
            <line x1="18.8" y1="13.6" x2="21.8" y2="11.6" />
          </g>
          <line x1="21.5" y1="4.2" x2="20.3" y2="6.0" stroke="#FFFFFF" strokeWidth="0.7" />
          <line x1="22.4" y1="4.8" x2="21.2" y2="6.6" stroke="#FFFFFF" strokeWidth="0.7" />
          <line x1="20.3" y1="14.0" x2="21.5" y2="15.8" stroke="#FFFFFF" strokeWidth="0.7" />
          <line x1="19.4" y1="14.6" x2="20.6" y2="16.4" stroke="#FFFFFF" strokeWidth="0.7" />
          <line x1="21.9" y1="12.9" x2="23.1" y2="14.7" stroke="#FFFFFF" strokeWidth="0.7" />
          <line x1="8.1" y1="12.9" x2="6.9" y2="14.7" stroke="#FFFFFF" strokeWidth="0.7" />
        </>
      )}

      {code === 'ms' && (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <rect width="30" height="1.43" y="0" fill="#CC0001" />
          <rect width="30" height="1.43" y="2.86" fill="#CC0001" />
          <rect width="30" height="1.43" y="5.71" fill="#CC0001" />
          <rect width="30" height="1.43" y="8.57" fill="#CC0001" />
          <rect width="30" height="1.43" y="11.43" fill="#CC0001" />
          <rect width="30" height="1.43" y="14.29" fill="#CC0001" />
          <rect width="30" height="1.43" y="17.14" fill="#CC0001" />
          <rect width="15" height="11.43" fill="#010066" />
          <circle cx="6.2" cy="5.7" r="3.4" fill="#FFCC00" />
          <circle cx="7.2" cy="5.7" r="2.8" fill="#010066" />
          <polygon
            points="9.7,3.1 10.2,4.6 11.7,4.2 10.7,5.4 11.9,6.5 10.4,6.4 10.2,7.9 9.5,6.6 8.2,7.3 8.9,6.0 7.6,5.2 9.1,4.8"
            fill="#FFCC00"
          />
        </>
      )}

      {code === 'ca' && (
        <>
          <rect width="30" height="20" fill="#FCDD09" />
          <rect y="2.22" width="30" height="2.22" fill="#DA121A" />
          <rect y="6.67" width="30" height="2.22" fill="#DA121A" />
          <rect y="11.11" width="30" height="2.22" fill="#DA121A" />
          <rect y="15.56" width="30" height="2.22" fill="#DA121A" />
        </>
      )}

      {code === 'ar' && (
        <>
          <rect width="30" height="20" fill="#006B3F" />
          <circle cx="15" cy="10" r="6.4" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="32 9" strokeDashoffset="-11" />
          <circle cx="15.5" cy="10" r="3.6" fill="#FFFFFF" />
          <circle cx="14.2" cy="10" r="3.0" fill="#006B3F" />
        </>
      )}

      {code === 'lb' && (
        <>
          <rect width="30" height="6.67" fill="#EA141D" />
          <rect y="6.67" width="30" height="6.67" fill="#FFFFFF" />
          <rect y="13.33" width="30" height="6.67" fill="#00A3E0" />
        </>
      )}

      {code === 'tl' && (
        <>
          <rect width="30" height="10" fill="#0038A8" />
          <rect y="10" width="30" height="10" fill="#CE1126" />
          <polygon points="0,0 13,10 0,20" fill="#FFFFFF" />
          <circle cx="4.5" cy="10" r="2.2" fill="#FCD116" />
          <circle cx="1.8" cy="3.2" r="0.7" fill="#FCD116" />
          <circle cx="1.8" cy="16.8" r="0.7" fill="#FCD116" />
          <circle cx="10.2" cy="10" r="0.7" fill="#FCD116" />
        </>
      )}

      {code === 'pt' && (
        <>
          <rect width="12" height="20" fill="#006600" />
          <rect x="12" width="18" height="20" fill="#FF0000" />
          <circle cx="12" cy="10" r="3.6" fill="#FFCC00" stroke="#D4A000" strokeWidth="0.4" />
          <path d="M10.4,8.2 H13.6 V10.7 A1.6,1.6 0 0 1 10.4,10.7 Z" fill="#FFFFFF" stroke="#B30000" strokeWidth="0.6" />
          <rect x="11.4" y="8.9" width="1.2" height="1.4" fill="#003399" />
        </>
      )}

      {code === 'de' && (
        <>
          <rect width="30" height="6.67" fill="#000000" />
          <rect y="6.67" width="30" height="6.67" fill="#DD0000" />
          <rect y="13.33" width="30" height="6.67" fill="#FFCE00" />
        </>
      )}

      {code === 'hi' && (
        <>
          <rect width="30" height="6.67" fill="#FF9933" />
          <rect y="6.67" width="30" height="6.67" fill="#FFFFFF" />
          <rect y="13.33" width="30" height="6.67" fill="#138808" />
          <circle cx="15" cy="10" r="2.3" fill="none" stroke="#000080" strokeWidth="0.7" />
          <circle cx="15" cy="10" r="0.55" fill="#000080" />
        </>
      )}

      {code === 'ur' && (
        <>
          <rect width="7.5" height="20" fill="#FFFFFF" />
          <rect x="7.5" width="22.5" height="20" fill="#01411C" />
          <circle cx="19" cy="10" r="5" fill="#FFFFFF" />
          <circle cx="20.4" cy="9.1" r="4.3" fill="#01411C" />
          <polygon
            points="22.5,5.8 23.1,7.3 24.7,7.4 23.5,8.4 23.8,9.9 22.5,9.1 21.2,9.9 21.5,8.4 20.3,7.4 21.9,7.3"
            fill="#FFFFFF"
          />
        </>
      )}

      {code === 'zh' && (
        <>
          <rect width="30" height="20" fill="#DE2910" />
          <polygon
            points="5,3.2 5.9,6 8.8,6 6.5,7.7 7.4,10.5 5,8.8 2.6,10.5 3.5,7.7 1.2,6 4.1,6"
            fill="#FFDE00"
          />
          <circle cx="10.2" cy="3.2" r="0.85" fill="#FFDE00" />
          <circle cx="12.1" cy="5.2" r="0.85" fill="#FFDE00" />
          <circle cx="12.1" cy="7.9" r="0.85" fill="#FFDE00" />
          <circle cx="10.2" cy="9.9" r="0.85" fill="#FFDE00" />
        </>
      )}

      {code === 'zh-TW' && (
        <>
          <rect width="30" height="20" fill="#FE0000" />
          <rect width="15" height="10" fill="#000095" />
          <polygon
            points="7.5,1.4 8.2,3.4 10.2,2.4 9.2,4.3 11.2,5 9.2,5.7 10.2,7.6 8.2,6.6 7.5,8.6 6.8,6.6 4.8,7.6 5.8,5.7 3.8,5 5.8,4.3 4.8,2.4 6.8,3.4"
            fill="#FFFFFF"
          />
          <circle cx="7.5" cy="5" r="2.0" fill="#000095" />
          <circle cx="7.5" cy="5" r="1.55" fill="#FFFFFF" />
        </>
      )}

      {code === 'tr' && (
        <>
          <rect width="30" height="20" fill="#E30A17" />
          <circle cx="12" cy="10" r="5" fill="#FFFFFF" />
          <circle cx="13.4" cy="10" r="4" fill="#E30A17" />
          <polygon
            points="19.3,7.3 19.9,9.1 21.8,9.1 20.3,10.2 20.9,12 19.3,10.9 17.7,12 18.3,10.2 16.8,9.1 18.7,9.1"
            fill="#FFFFFF"
          />
        </>
      )}

      {code === 'ja' && (
        <>
          <rect width="30" height="20" fill="#FFFFFF" />
          <circle cx="15" cy="10" r="5.5" fill="#BC002D" />
        </>
      )}

      {code === 'ru' && (
        <>
          <rect width="30" height="6.67" fill="#FFFFFF" />
          <rect y="6.67" width="30" height="6.67" fill="#0039A6" />
          <rect y="13.33" width="30" height="6.67" fill="#D52B1E" />
        </>
      )}

      {code === 'uk' && (
        <>
          <rect width="30" height="10" fill="#005BBB" />
          <rect y="10" width="30" height="10" fill="#FFD500" />
        </>
      )}

      {code === 'el' && (
        <>
          <rect width="30" height="20" fill="#0D5EAF" />
          <rect y="2.22" width="30" height="2.22" fill="#FFFFFF" />
          <rect y="6.67" width="30" height="2.22" fill="#FFFFFF" />
          <rect y="11.11" width="30" height="2.22" fill="#FFFFFF" />
          <rect y="15.56" width="30" height="2.22" fill="#FFFFFF" />
          <rect width="11.11" height="11.11" fill="#0D5EAF" />
          <rect x="4.44" width="2.22" height="11.11" fill="#FFFFFF" />
          <rect y="4.44" width="11.11" height="2.22" fill="#FFFFFF" />
        </>
      )}

      {code === 'hy' && (
        <>
          <rect width="30" height="6.67" fill="#D90012" />
          <rect y="6.67" width="30" height="6.67" fill="#0033A0" />
          <rect y="13.33" width="30" height="6.67" fill="#F2A800" />
        </>
      )}

      {code === 'az' && (
        <>
          <rect width="30" height="6.67" fill="#00B5E2" />
          <rect y="6.67" width="30" height="6.67" fill="#EF3340" />
          <rect y="13.33" width="30" height="6.67" fill="#509E2F" />
          <circle cx="14.5" cy="10" r="2.7" fill="#FFFFFF" />
          <circle cx="15.3" cy="10" r="2.2" fill="#EF3340" />
          <circle cx="18.2" cy="10" r="1.1" fill="#FFFFFF" />
        </>
      )}

      {code === 'vi' && (
        <>
          <rect width="30" height="20" fill="#DA251D" />
          <polygon
            points="15,4 16.6,8.8 21.7,8.8 17.6,11.8 19.1,16.6 15,13.6 10.9,16.6 12.4,11.8 8.3,8.8 13.4,8.8"
            fill="#FFCD00"
          />
        </>
      )}

      {code === 'id' && (
        <>
          <rect width="30" height="10" fill="#CE1126" />
          <rect y="10" width="30" height="10" fill="#FFFFFF" />
        </>
      )}

      {code === 'fr' && (
        <>
          <rect width="10" height="20" fill="#002395" />
          <rect x="10" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" width="10" height="20" fill="#ED2939" />
        </>
      )}

      {code === 'it' && (
        <>
          <rect width="10" height="20" fill="#009246" />
          <rect x="10" width="10" height="20" fill="#FFFFFF" />
          <rect x="20" width="10" height="20" fill="#CE2B37" />
        </>
      )}

      {code === 'is' && (
        <>
          <rect width="30" height="20" fill="#02529C" />
          <rect x="8" width="5" height="20" fill="#FFFFFF" />
          <rect y="7.5" width="30" height="5" fill="#FFFFFF" />
          <rect x="9.25" width="2.5" height="20" fill="#DC1E35" />
          <rect y="8.75" width="30" height="2.5" fill="#DC1E35" />
        </>
      )}

      {code === 'da' && (
        <>
          <rect width="30" height="20" fill="#C8102E" />
          <rect x="9" width="3.5" height="20" fill="#FFFFFF" />
          <rect y="8.25" width="30" height="3.5" fill="#FFFFFF" />
        </>
      )}

      {code === 'no' && (
        <>
          <rect width="30" height="20" fill="#BA0C2F" />
          <rect x="8" width="5.5" height="20" fill="#FFFFFF" />
          <rect y="7.25" width="30" height="5.5" fill="#FFFFFF" />
          <rect x="9.5" width="2.5" height="20" fill="#00205B" />
          <rect y="8.75" width="30" height="2.5" fill="#00205B" />
        </>
      )}

      {code === 'bn' && (
        <>
          <rect width="30" height="20" fill="#006A4E" />
          <circle cx="13.5" cy="10" r="6" fill="#F42A41" />
        </>
      )}
    </svg>
  );
};
