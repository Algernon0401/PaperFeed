
import * as React from "react";
import { cn } from '@kit/ui/utils';

type Props = {
  width?: number | string;
  className?: string;
  title?: string;
};

export default function LogoH15BAlmond({
  width,
  className,
  title = "H15B-ALMOND",
}: Props) {
  return (
    <svg
      width={width}
      className={cn(`w-[180px] lg:w-[200px]`, className)}
      viewBox="0 0 733 140"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
    >
      <defs>
        {/* Colour */}
        <style>
          {`.brand-stroke{stroke:currentColor;stroke-width:8;stroke-linecap:round;stroke-linejoin:round}
            .brand-fill{fill:currentColor}`}
        </style>
      </defs>

      {/* Graphic - outside */}
      <g transform="translate(6,6)">
        <path
          className="brand-stroke"
          fill="none"
          d="M64 4
             C 48 18, 28 46, 24 78
             C 22 95, 25 112, 34 123
             C 46 137, 64 142, 82 138
             C 98 134,110 124,118 110
             C 124 100,127 88,126 78
             C 124 46,106 18,90 4
             C 82 -2,72 -2,64 4 Z"
        />
        {/* Graphic - inside */}
        <path className="brand-stroke" d="M74 24 C66 48,64 92,74 130" />
        <path className="brand-stroke" d="M98 44 C100 66,98 90,88 116" />
        <path className="brand-stroke" d="M50 44 C48 66,50 90,60 116" />

        <circle className="brand-fill" cx="60" cy="82" r="4.5" />
        <circle className="brand-fill" cx="84" cy="82" r="4.5" />
        <path className="brand-stroke" d="M56 98 C64 105,80 105,88 98" />

        <path className="brand-stroke" d="M22 64 L8 56" />
        <path className="brand-stroke" d="M26 46 L14 30" />
      </g>

      {/* Text Brand */}
      <g transform="translate(160,32)">
        <text
          x="0"
          y="70"
          className="brand-fill"
          fontFamily="Inter, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
          fontSize="64"
          fontWeight="800"
          letterSpacing="2"
        >
          H15B-ALMOND
        </text>
        {/* Slogan */}
        {/* <text
          x="0"
          y="104"
          className="brand-fill"
          fontFamily="Inter, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
          fontSize="36"
          fontWeight="500"
          opacity="0.8"
        >
          UNSW Capstone Project
        </text> */}

      </g>
    </svg>
  );
}
