import React from 'react';

interface AHCLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  isMonochrome?: boolean;
  withOvalFrame?: boolean;
}

export const AHCLogoSymbol: React.FC<{ size?: 'sm' | 'md' | 'lg' | 'xl'; isMonochrome?: boolean }> = ({
  size = 'md',
  isMonochrome = false,
}) => {
  const dimensions = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-20 h-20',
    xl: 'w-28 h-28',
  }[size];

  const redColor = isMonochrome ? '#000000' : '#D31A28';
  const blueColor = isMonochrome ? '#000000' : '#00A0E3';

  return (
    <svg
      className={`${dimensions} shrink-0`}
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

export const AHCLogo: React.FC<AHCLogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  isMonochrome = false,
  withOvalFrame = false,
}) => {
  const redColor = isMonochrome ? '#000000' : '#C81E2B';
  const blackColor = isMonochrome ? '#000000' : '#111827';
  const frameColor = isMonochrome ? '#000000' : '#00A0E3';

  const heights = {
    sm: 'h-9 sm:h-10',
    md: 'h-12 sm:h-14',
    lg: 'h-16 sm:h-20',
    xl: 'h-24 sm:h-28',
  }[size];

  if (!showText) {
    return <AHCLogoSymbol size={size} isMonochrome={isMonochrome} />;
  }

  return (
    <div className={`inline-flex items-center ${className}`}>
      {/* Full horizontal logo rendered in SVG with smooth outer oval frame */}
      <svg
        className={`${heights} w-auto shrink-0 p-0.5`}
        viewBox="0 0 520 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Circled Oval Badge Enclosure surrounding Symbol + Text */}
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

        {/* Symbol Portion matching AHCLogoSymbol exactly */}
        <g transform="translate(0, -10)">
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
            fill={isMonochrome ? '#000000' : '#00A0E3'}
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
        </g>

        {/* Text Portion */}
        <g transform="translate(185, 20)">
          {/* Top Line: AL-SHAAFI */}
          <text
            x="0"
            y="52"
            fill={redColor}
            fontSize="54"
            fontWeight="900"
            fontFamily="Georgia, 'Times New Roman', serif"
            letterSpacing="-0.5"
          >
            AL-SHAAFI
          </text>

          {/* Middle Line: HEALTH CARE */}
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

          {/* Bottom Line: Urdu Text */}
          <text
            x="315"
            y="136"
            textAnchor="end"
            fill={redColor}
            fontSize="38"
            fontWeight="700"
            fontFamily="'Jameel Noori Nastaleeq', 'Noto Naskh Arabic', 'Traditional Arabic', serif"
          >
            الشافی ہیلتھ کیئر
          </text>
        </g>
      </svg>
    </div>
  );
};
