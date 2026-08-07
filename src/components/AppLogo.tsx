import React from 'react';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'light' | 'dark' | 'white' | 'cyan';
  showText?: boolean;
  className?: string;
  stacked?: boolean;
}

export const AppLogo: React.FC<AppLogoProps> = ({
  size = 'md',
  variant = 'cyan',
  showText = true,
  className = '',
  stacked = false,
}) => {
  const sizeMap = {
    sm: { icon: 32, text: 'text-sm', sub: 'text-[8px]' },
    md: { icon: 42, text: 'text-lg', sub: 'text-[9px]' },
    lg: { icon: 64, text: 'text-2xl', sub: 'text-xs' },
    xl: { icon: 84, text: 'text-3xl', sub: 'text-sm' },
  };

  const { icon, text, sub } = sizeMap[size];

  const textColor =
    variant === 'white'
      ? 'text-white'
      : variant === 'cyan'
      ? 'text-[#009fb0]'
      : 'text-[#1e293b]';

  const subTextColor =
    variant === 'white'
      ? 'text-cyan-100/90'
      : 'text-[#64748b]';

  return (
    <div className={`inline-flex ${stacked ? 'flex-col items-center text-center gap-2' : 'items-center gap-3'} ${className}`}>
      {/* SVG Emblem matching the Interlocking Chain & Leaf Emblem from the design */}
      <div className="relative shrink-0 flex items-center justify-center">
        <svg
          width={icon}
          height={icon}
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-sm transition-transform hover:scale-105"
        >
          <defs>
            <linearGradient id="cyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00c8d7" />
              <stop offset="100%" stopColor="#0092a0" />
            </linearGradient>
            <linearGradient id="whiteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e0f7fa" />
            </linearGradient>
          </defs>

          {/* Left Leaf Shape */}
          <path
            d="M22 45 C15 30, 30 18, 42 22 C48 35, 38 52, 22 45 Z"
            fill={variant === 'white' ? 'url(#whiteGrad)' : 'url(#cyanGrad)'}
          />

          {/* Right Leaf Shape */}
          <path
            d="M98 75 C105 90, 90 102, 78 98 C72 85, 82 68, 98 75 Z"
            fill={variant === 'white' ? 'url(#whiteGrad)' : 'url(#cyanGrad)'}
          />

          {/* Top Interlocking Chain Link Oval */}
          <rect
            x="36"
            y="26"
            width="56"
            height="32"
            rx="16"
            transform="rotate(45 36 26)"
            fill="none"
            stroke={variant === 'white' ? '#ffffff' : '#00acc1'}
            strokeWidth="9"
          />

          {/* Bottom Interlocking Chain Link Oval */}
          <rect
            x="50"
            y="40"
            width="56"
            height="32"
            rx="16"
            transform="rotate(45 50 40)"
            fill="none"
            stroke={variant === 'white' ? '#e0f7fa' : '#00838f'}
            strokeWidth="9"
          />

          {/* Center Check / Interlock Accent */}
          <circle
            cx="60"
            cy="60"
            r="7"
            fill={variant === 'white' ? '#00acc1' : '#ffffff'}
          />
        </svg>
      </div>

      {/* Brand Text */}
      {showText && (
        <div className={`flex flex-col leading-tight ${stacked ? 'items-center' : 'items-start'}`}>
          <span className={`font-black tracking-tight ${text} ${textColor}`}>
            qms<span className={variant === 'white' ? 'text-white/90' : 'text-[#00838f]'}>audit</span>
          </span>
          <span className={`font-bold tracking-widest uppercase ${sub} ${subTextColor}`}>
            Quality Management System
          </span>
        </div>
      )}
    </div>
  );
};

