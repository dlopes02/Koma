import { ImageResponse } from 'next/og';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#09090D',
          borderRadius: '8px',
          border: '2px solid #FF4632',
          position: 'relative',
        }}
      >
        <span
          style={{
            color: '#F5F0E6',
            fontSize: '19px',
            fontWeight: 800,
            letterSpacing: '-0.04em',
            lineHeight: 1,
            fontFamily: 'sans-serif',
          }}
        >
          K
        </span>
      </div>
    ),
    { ...size },
  );
}
