import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export type VideoProps = {
  kategori: string;
  judul: string;
  isi: string;
  warnaAksen: string;
};

export const MyVideo: React.FC<VideoProps> = ({
  kategori,
  judul,
  isi,
  warnaAksen,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const scaleJudul = spring({
    frame,
    fps,
    config: { damping: 12 },
  });

  const opacityIsi = interpolate(frame, [15, 35], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        color: 'white',
        fontFamily: 'sans-serif',
        justifyContent: 'center',
        alignItems: 'center',
        padding: isVertical ? 80 : 120,
      }}
    >
      <div
        style={{
          backgroundColor: warnaAksen,
          padding: '12px 28px',
          borderRadius: 999,
          fontSize: isVertical ? 28 : 24,
          fontWeight: 'bold',
          marginBottom: 32,
          textTransform: 'uppercase',
          letterSpacing: 2,
        }}
      >
        {kategori}
      </div>

      <h1
        style={{
          fontSize: isVertical ? 72 : 82,
          fontWeight: 800,
          textAlign: 'center',
          lineHeight: 1.15,
          margin: '0 0 36px 0',
          maxWidth: isVertical ? '100%' : '80%',
          transform: `scale(${scaleJudul})`,
        }}
      >
        {judul}
      </h1>

      <p
        style={{
          fontSize: isVertical ? 36 : 34,
          textAlign: 'center',
          lineHeight: 1.5,
          color: '#cbd5e1',
          maxWidth: isVertical ? '95%' : '70%',
          opacity: opacityIsi,
          margin: 0,
        }}
      >
        {isi}
      </p>
    </AbsoluteFill>
  );
};
