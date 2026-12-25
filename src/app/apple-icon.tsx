import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#080705',
          backgroundImage:
            'radial-gradient(circle at 28% 22%, rgba(145, 47, 64, 0.36), transparent 64%), radial-gradient(circle at 80% 82%, rgba(112, 38, 50, 0.32), transparent 62%)',
        }}
      >
        <svg
          width="132"
          height="132"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id="koma-apple-bg"
              x1="3"
              y1="2"
              x2="37"
              y2="38"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#A9394C" />
              <stop offset="52%" stopColor="#912F40" />
              <stop offset="100%" stopColor="#631F2B" />
            </linearGradient>
          </defs>
          <path
            d="M10 2H31L38 9V30C38 34.4183 34.4183 38 30 38H9L2 31V10C2 5.58172 5.58172 2 10 2Z"
            fill="url(#koma-apple-bg)"
          />
          <path
            d="M10.4 3.4H30.3L36.6 9.7V29.6C36.6 33.466 33.466 36.6 29.6 36.6H9.7L3.4 30.3V10.4C3.4 6.53401 6.53401 3.4 10.4 3.4Z"
            stroke="#FFFFFA"
            strokeOpacity="0.26"
            strokeWidth="1"
          />
          <path
            d="M9.8 12.4L11.8 10.4H15.2V29.6H9.8V12.4Z"
            fill="#FFFFFA"
          />
          <path
            d="M17 20L24.8 10.4H30.2L22.6 19.9L30.4 29.6H24.8L17 20Z"
            fill="#FFFFFA"
          />
          <path
            d="M32.8 2.6Q32.8 7.2 37.4 7.2Q32.8 7.2 32.8 11.8Q32.8 7.2 28.2 7.2Q32.8 7.2 32.8 2.6Z"
            fill="#EAB34B"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
