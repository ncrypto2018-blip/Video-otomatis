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

  // Gerakan kamera sinematik halus untuk gambar statis
  const zoom = interpolate(frame, [0, dur], [1.0, 1.12], {
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, [0, dur], [index % 2 === 0 ? -18 : 18, 0], {
    extrapolateRight: 'clamp',
  });

  // Transisi fade-to-black antar adegan
  const enterOpacity = interpolate(frame, [0, 14], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const exitOpacity = interpolate(frame, [dur - 14, dur], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slideOpacity = Math.min(enterOpacity, exitOpacity);

  // Teks kata kunci penting (muncul di seperempat awal lalu memudar halus)
  const keyword = (slide.kataKunci ?? slide.judul ?? '').trim();
  const hasKeyword = keyword.length > 0;
  const hasStat = /\d/.test(keyword) && keyword.includes('%');

  const kwEnter = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 16, stiffness: 120, overshootClamping: true },
  });
  const kwOutStart = Math.max(40, Math.round(dur * 0.78));
  const kwExit = interpolate(
    frame,
    [kwOutStart, Math.min(dur - 8, kwOutStart + 18)],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const kwOpacity = kwEnter * kwExit;
  const kwTranslateY = interpolate(kwEnter, [0, 1], [28, 0]);
  const lineW = interpolate(frame, [14, 38], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
      {/* Visual Asli: Klip Video MP4 atau Foto */}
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
              filter: 'brightness(0.56) contrast(1.18) saturate(0.72)',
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
              transform: `scale(${zoom}) translateX(${panX}px)`,
              filter: 'brightness(0.56) contrast(1.18) saturate(0.72)',
            }}
          />
        )
      ) : null}

      {/* Color Grading Gelap + Vignette Sinematik */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at center, rgba(2,6,23,0.12) 25%, rgba(2,6,23,0.88) 100%)',
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(2,6,23,0.45) 0%, rgba(2,6,23,0.15) 45%, rgba(2,6,23,0.88) 100%)',
        }}
      />

      {slide.vo ? <Audio src={staticFile(slide.vo)} volume={1} /> : null}

      {/* Teks Kata Penting Saja (Gaya Dokumenter Minimalis) */}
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
          <div
            style={{
              marginTop: 18,
              width: `${lineW}%`,
              maxWidth: isVertical ? 260 : 340,
              height: 4,
              borderRadius: 99,
              background: `linear-gradient(90deg, transparent, ${warnaAksen}, transparent)`,
              boxShadow: `0 0 18px ${warnaAksen}`,
            }}
          />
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
          volume={hasVoice ? 0.06 : 0.14}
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
