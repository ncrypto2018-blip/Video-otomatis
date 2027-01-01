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
import { Audio, Video } from '@remotion/media';

export type SlideItem = {
  judul: string;
  isi: string;
  kataKunci?: string;
  bg: string;
  vo: string;
  durationInFrames: number;
};

export type VideoProps = {
  kategori: string;
  warnaAksen: string;
  bgm: string;
  fullVo: string;
  slides: SlideItem[];
};

const SlideView: React.FC<{
  slide: SlideItem;
  index: number;
  warnaAksen: string;
}> = ({ slide, index, warnaAksen }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const dur = slide.durationInFrames || 120;

  // Variasi 4 arah gerakan kamera agar gambar statis tidak terasa kaku
  const mode = index % 4;
  const zoom =
    mode === 0 || mode === 2
      ? interpolate(frame, [0, dur], [1.02, 1.15], { extrapolateRight: 'clamp' })
      : interpolate(frame, [0, dur], [1.15, 1.02], { extrapolateRight: 'clamp' });

  const panX =
    mode === 0
      ? interpolate(frame, [0, dur], [-20, 12], { extrapolateRight: 'clamp' })
      : mode === 1
        ? interpolate(frame, [0, dur], [20, -12], { extrapolateRight: 'clamp' })
        : 0;

  const panY =
    mode === 2
      ? interpolate(frame, [0, dur], [14, -14], { extrapolateRight: 'clamp' })
      : mode === 3
        ? interpolate(frame, [0, dur], [-14, 14], { extrapolateRight: 'clamp' })
        : 0;

  // Transisi fade-to-black halus antar adegan
  const enterOpacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const exitOpacity = interpolate(frame, [dur - 12, dur], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slideOpacity = Math.min(enterOpacity, exitOpacity);

  // Teks kata kunci hanya muncul jika KATA_KUNCI di naskah.txt diisi
  const keyword = (slide.kataKunci ?? '').trim();
  const hasKeyword = keyword.length > 0;
  const hasStat = /\d/.test(keyword) && keyword.includes('%');

  const kwEnter = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 16, stiffness: 120, overshootClamping: true },
  });
  const kwOutStart = Math.max(36, Math.round(dur * 0.78));
  const kwExit = interpolate(
    frame,
    [kwOutStart, Math.min(dur - 8, kwOutStart + 16)],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const kwOpacity = kwEnter * kwExit;
  const kwTranslateY = interpolate(kwEnter, [0, 1], [24, 0]);

  const isVideo = /\.(mp4|webm|mov|m4v)$/i.test(slide.bg || '');

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#020617',
        color: 'white',
        fontFamily: 'sans-serif',
        opacity: slideOpacity,
      }}
    >
      {slide.bg ? (
        isVideo ? (
          <Video
            src={staticFile(slide.bg)}
            muted
            loop
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'brightness(0.55) contrast(1.18) saturate(0.72)',
            }}
          />
        ) : (
          <Img
            src={staticFile(slide.bg)}
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${zoom}) translate(${panX}px, ${panY}px)`,
              filter: 'brightness(0.55) contrast(1.18) saturate(0.72)',
            }}
          />
        )
      ) : null}

      {/* Vignette & nuansa gelap dokumenter */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at center, rgba(2,6,23,0.10) 25%, rgba(2,6,23,0.88) 100%)',
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(2,6,23,0.45) 0%, rgba(2,6,23,0.15) 45%, rgba(2,6,23,0.86) 100%)',
        }}
      />

      {slide.vo ? <Audio src={staticFile(slide.vo)} volume={1} /> : null}

      {hasKeyword ? (
        <div
          style={{
            position: 'absolute',
            left: isVertical ? 48 : 110,
            right: isVertical ? 48 : 110,
            bottom: isVertical ? 170 : 105,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: kwOpacity,
            transform: `translateY(${kwTranslateY}px)`,
          }}
        >
          <div
            style={{
              fontSize: hasStat
                ? isVertical
                  ? 76
                  : 86
                : isVertical
                  ? 54
                  : 64,
              fontWeight: 900,
              letterSpacing: 4,
              textTransform: 'uppercase',
              textAlign: 'center',
              color: hasStat ? warnaAksen : '#f8fafc',
              textShadow:
                '0 6px 28px rgba(0,0,0,0.95), 0 2px 8px rgba(0,0,0,0.9)',
              lineHeight: 1.15,
            }}
          >
            {keyword}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const MyVideo: React.FC<VideoProps> = ({
  bgm,
  fullVo,
  slides,
  warnaAksen,
}) => {
  const hasVoice = Boolean(fullVo || slides.some((s) => Boolean(s.vo)));

  return (
    <AbsoluteFill style={{ backgroundColor: '#020617' }}>
      {bgm ? (
        <Audio
          src={staticFile(bgm)}
          volume={hasVoice ? 0.05 : 0.14}
          loop
        />
      ) : null}
      {fullVo ? <Audio src={staticFile(fullVo)} volume={1} /> : null}
      <Series>
        {slides.map((slide, index) => (
          <Series.Sequence
            key={index}
            durationInFrames={slide.durationInFrames || 120}
          >
            <SlideView
              slide={slide}
              index={index}
              warnaAksen={warnaAksen || '#38bdf8'}
            />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
