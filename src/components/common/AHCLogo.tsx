import React, { useState } from 'react';

export const AHC_LOGO_IMAGE_PATH = '/assets/aistudio/image_3d2ce4ec.png';

export interface AHCLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  isMonochrome?: boolean;
  withOvalFrame?: boolean;
}

/**
 * Symbol-only portion of Al-Shaafi Health Care (Crescent + Medical Cross + Tooth + AHC)
 * Used in compact watermarks, receipts, or icon badges.
 */
export const AHCLogoSymbol: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isMonochrome?: boolean;
  className?: string;
}> = ({
  size = 'md',
  isMonochrome = false,
  className = '',
}) => {
  const dimensions = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-20 h-20',
    xl: 'w-28 h-28',
  }[size];

  const redColor = isMonochrome ? '#000000' : '#C81E2B';
  const blueColor = isMonochrome ? '#000000' : '#00A0E3';

  return (
    <svg
      className={`${dimensions} shrink-0 ${className}`}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Outer Red Crescent Arc */}
      <path
        d="M 120,20 C 60,20 18,65 18,120 C 18,165 55,190 110,190 C 145,190 172,165 178,125 C 179,118 175,115 170,118 C 160,128 140,174 105,174 C 62,174 34,148 34,115 C 34,70 70,32 120,32 C 126,32 128,26 120,20 Z"
        fill={redColor}
      />

      {/* Red Medical Cross */}
      <path
        d="M 85,25 H 125 V 118 H 85 Z M 52,56 H 158 V 94 H 52 Z"
        fill={redColor}
      />

      {/* Blue Tooth Graphic with White Outline */}
      <path
        d="M 105,45 C 125,45 138,52 138,73 C 138,94 126,108 120,131 C 117,143 109,143 105,123 C 104,118 104,118 103,123 C 99,143 91,143 88,131 C 82,108 70,94 70,73 C 70,52 83,45 105,45 Z"
        fill={blueColor}
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Tooth Highlight */}
      <path
        d="M 105,50 C 118,50 128,55 128,70 C 128,84 120,96 116,112 C 114,120 110,120 107,108 C 106,103 106,103 105,108 C 102,120 98,120 96,112 C 92,96 84,84 84,70 C 84,55 94,50 105,50 Z"
        fill="#FFFFFF"
        opacity="0.3"
      />

      {/* Large Bold Red AHC Text at Bottom Crescent */}
      <text
        x="105"
        y="172"
        textAnchor="middle"
        fill={redColor}
        fontSize="34"
        fontWeight="900"
        fontFamily="Georgia, 'Times New Roman', serif"
        letterSpacing="2"
      >
        AHC
      </text>
    </svg>
  );
};

/**
 * Main Al-Shaafi Health Care Logo component.
 * Uses the official 3D embossed transparent PNG logo asset:
 * /assets/aistudio/image_3d2ce4ec.png
 */
export const AHCLogo: React.FC<AHCLogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  isMonochrome = false,
  withOvalFrame = false,
}) => {
  const [hasError, setHasError] = useState(false);

  const heights = {
    sm: 'h-8 sm:h-9',
    md: 'h-10 sm:h-12',
    lg: 'h-14 sm:h-16',
    xl: 'h-20 sm:h-24',
  }[size];

  if (!showText) {
    return <AHCLogoSymbol size={size} isMonochrome={isMonochrome} className={className} />;
  }

  // Fallback SVG if image is blocked or unavailable
  if (hasError) {
    const redColor = isMonochrome ? '#000000' : '#C81E2B';
    const blackColor = isMonochrome ? '#000000' : '#111827';
    const frameColor = isMonochrome ? '#000000' : '#00A0E3';

    return (
      <div className={`inline-flex items-center ${className}`}>
        <svg
          className={`${heights} w-auto shrink-0 p-0.5`}
          viewBox="0 0 520 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {withOvalFrame && (
            <ellipse
              cx="260"
              cy="90"
              rx="252"
              ry="83"
              stroke={frameColor}
              strokeWidth="3.5"
              fill="none"
            />
          )}
          <g transform="translate(0, -10)">
            <path
              d="M 120,20 C 60,20 18,65 18,120 C 18,165 55,190 110,190 C 145,190 172,165 178,125 C 179,118 175,115 170,118 C 160,128 140,174 105,174 C 62,174 34,148 34,115 C 34,70 70,32 120,32 C 126,32 128,26 120,20 Z"
              fill={redColor}
            />
            <path
              d="M 85,25 H 125 V 118 H 85 Z M 52,56 H 158 V 94 H 52 Z"
              fill={redColor}
            />
            <path
              d="M 105,45 C 125,45 138,52 138,73 C 138,94 126,108 120,131 C 117,143 109,143 105,123 C 104,118 104,118 103,123 C 99,143 91,143 88,131 C 82,108 70,94 70,73 C 70,52 83,45 105,45 Z"
              fill={isMonochrome ? '#000000' : '#00A0E3'}
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <text
              x="105"
              y="172"
              textAnchor="middle"
              fill={redColor}
              fontSize="34"
              fontWeight="900"
              fontFamily="Georgia, 'Times New Roman', serif"
            >
              AHC
            </text>
          </g>
          <g transform="translate(185, 20)">
            <text
              x="0"
              y="52"
              fill={redColor}
              fontSize="54"
              fontWeight="900"
              fontFamily="Georgia, 'Times New Roman', serif"
            >
              AL-SHAAFI
            </text>
            <text
              x="0"
              y="88"
              fill={blackColor}
              fontSize="26"
              fontWeight="900"
              fontFamily="'Helvetica Neue', Arial, sans-serif"
              letterSpacing="8"
            >
              HEALTH CARE
            </text>
            <text
              x="315"
              y="136"
              textAnchor="end"
              fill={redColor}
              fontSize="38"
              fontWeight="700"
            >
              الشافی ہیلتھ کیئر
            </text>
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 transition-all ${
        withOvalFrame
          ? 'rounded-full border-2 border-[#00A0E3] px-3.5 py-1.5 bg-white shadow-xs'
          : ''
      } ${className}`}
    >
      <img
        src={AHC_LOGO_IMAGE_PATH}
        alt="Al-Shaafi Health Care - الشافی ہیلتھ کیئر"
        className={`${heights} w-auto object-contain shrink-0 select-none drop-shadow-2xs`}
        style={
          isMonochrome
            ? { filter: 'grayscale(100%) contrast(150%)' }
            : undefined
        }
        onError={() => setHasError(true)}
      />
    </div>
  );
};
