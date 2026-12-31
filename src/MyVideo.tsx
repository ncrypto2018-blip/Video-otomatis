import React from 'react';
import {
  AbsoluteFill,
  Img,
  Series,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Audio } from '@remotion/media';

export type SlideItem = {
  judul: string;
  isi: string;
  bg: string;
  vo: string;
  durationInFrames: number;
};

export type VideoProps = {
  kategori: string;
  warnaAksen: string;
  bgm: string;
  slides: SlideItem[];
};

const SlideView: React.FC<{
  slide: SlideItem;
  index: number;
  total: number;
  kategori: string;
  warnaAksen: string;
}> = ({ slide, index, total, kategori, warnaAksen }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const zoom = interpolate(frame, [0, slide.durationInFrames], [1.0, 1.12], {
    extrapolateRight: 'clamp',
  });

  const judulScale = spring({
    frame,
    fps,
    config: { damping: 14 },
  });

  const isiOpacity = interpolate(frame, [10, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const isiY = interpolate(frame, [10, 26], [24, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0f172a',
        color: 'white',
        fontFamily: 'sans-serif',
      }}
    >
      {slide.bg ? (
        <Img
          src={staticFile(slide.bg)}
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${zoom})`,
          }}
        />
      ) : null}

      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(15,23,42,0.72) 0%, rgba(15,23,42,0.86) 55%, rgba(15,23,42,0.94) 100%)',
        }}
      />

      {slide.vo ? <Audio src={staticFile(slide.vo)} volume={1} /> : null}

      <div
        style={{
          position: 'absolute',
          top: isVertical ? 90 : 50,
          left: isVertical ? 60 : 100,
          right: isVertical ? 60 : 100,
          display: 'flex',
          gap: 12,
        }}
      >
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 8,
              borderRadius: 99,
              backgroundColor:
                i === index
                  ? warnaAksen
                  : i < index
                    ? 'rgba(255,255,255,0.85)'
                    : 'rgba(255,255,255,0.25)',
            }}
          />
        ))}
      </div>

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isVertical ? '140px 70px' : '100px 140px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginBottom: 34,
          }}
        >
          <span
            style={{
              backgroundColor: warnaAksen,
              padding: '10px 24px',
              borderRadius: 999,
              fontSize: isVertical ? 26 : 22,
              fontWeight: 700,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
            }}
          >
            {kategori}
          </span>
          <span
            style={{
              backgroundColor: 'rgba(255,255,255,0.16)',
              padding: '10px 18px',
              borderRadius: 999,
              fontSize: isVertical ? 24 : 20,
              fontWeight: 700,
            }}
          >
            0{index + 1} / 0{total}
          </span>
        </div>

        <h1
          style={{
            fontSize: isVertical ? 68 : 76,
            fontWeight: 800,
            textAlign: 'center',
            lineHeight: 1.15,
            margin: '0 0 36px 0',
            maxWidth: isVertical ? '100%' : '85%',
            textShadow: '0 6px 24px rgba(0,0,0,0.45)',
            transform: `scale(${judulScale})`,
          }}
        >
          {slide.judul}
        </h1>

        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: 28,
            padding: isVertical ? '32px 36px' : '28px 44px',
            maxWidth: isVertical ? '96%' : '75%',
            opacity: isiOpacity,
            transform: `translateY(${isiY}px)`,
          }}
        >
          <p
            style={{
              fontSize: isVertical ? 36 : 32,
              textAlign: 'center',
              lineHeight: 1.5,
              color: '#f1f5f9',
              margin: 0,
            }}
          >
            {slide.isi}
          </p>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const MyVideo: React.FC<VideoProps> = ({
  kategori,
  warnaAksen,
  bgm,
  slides,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#0f172a' }}>
      {bgm ? <Audio src={staticFile(bgm)} volume={0.14} loop /> : null}
      <Series>
        {slides.map((slide, index) => (
          <Series.Sequence
            key={index}
            durationInFrames={slide.durationInFrames || 120}
          >
            <SlideView
              slide={slide}
              index={index}
              total={slides.length}
              kategori={kategori}
              warnaAksen={warnaAksen}
            />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
