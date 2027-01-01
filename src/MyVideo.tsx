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

export type CaptionWord = {
  text: string;
  startFrame: number;
  endFrame: number;
};

export type CaptionGroup = {
  startFrame: number;
  endFrame: number;
  words: CaptionWord[];
};

export type SlideItem = {
  judul: string;
  isi: string;
  kataKunci?: string;
  teksTengah?: string;
  subTengah?: string;
  bg: string;
  vo: string;
  durationInFrames: number;
};

export type VideoProps = {
  kategori: string;
  warnaAksen: string;
  bgm: string;
  fullVo: string;
  captions?: CaptionGroup[];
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

  // Variasi gerakan kamera sinematik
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

  const enterOpacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const exitOpacity = interpolate(frame, [dur - 12, dur], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slideOpacity = Math.min(enterOpacity, exitOpacity);

  // Kartu Tulisan Khusus + Sorotan Stabilo
  const centerText = (slide.teksTengah ?? slide.kataKunci ?? '').trim();
  const subCenter = (slide.subTengah ?? '').trim();
  const hasCenter = centerText.length > 0;

  const cEnter = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 15, stiffness: 130, overshootClamping: true },
  });
  const cOutStart = Math.max(60, Math.min(dur - 20, Math.round(dur * 0.78)));
  const cExit = interpolate(
    frame,
    [cOutStart, Math.min(dur - 6, cOutStart + 16)],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const cOpacity = cEnter * cExit;
  const cScale = interpolate(cEnter, [0, 1], [0.92, 1]);
  const cTranslateY = interpolate(cEnter, [0, 1], [28, 0]);

  const isVideo = /\.(mp4|webm|mov|m4v)$/i.test(slide.bg || '');

  // Pecah teks untuk mendeteksi ==bagian yang disorot stabilo==
  const parts = centerText.split(/(==[^=]+==)/g).filter(Boolean);
  let hlCounter = 0;

  const textFontSize = isVertical ? 40 : 48;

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
              filter: 'brightness(0.50) contrast(1.18) saturate(0.72)',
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
              filter: 'brightness(0.50) contrast(1.18) saturate(0.72)',
            }}
          />
        )
      ) : null}

      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at center, rgba(2,6,23,0.12) 25%, rgba(2,6,23,0.88) 100%)',
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(2,6,23,0.42) 0%, rgba(2,6,23,0.18) 45%, rgba(2,6,23,0.88) 100%)',
        }}
      />

      {slide.vo ? <Audio src={staticFile(slide.vo)} volume={1} /> : null}

      {/* Kartu Dokumen Tulisan + Efek Stabilo di Tengah Layar */}
      {hasCenter ? (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: isVertical ? '0 44px 150px' : '0 130px 115px',
          }}
        >
          <div
            style={{
              maxWidth: isVertical ? 940 : 1340,
              boxSizing: 'border-box',
              backgroundColor: 'rgba(10, 15, 30, 0.80)',
              border: '1.5px solid rgba(255, 255, 255, 0.14)',
              borderTop: `4px solid ${warnaAksen}`,
              borderRadius: 24,
              padding: isVertical ? '34px 32px' : '40px 56px',
              boxShadow: '0 26px 70px rgba(0, 0, 0, 0.72)',
              opacity: cOpacity,
              transform: `translateY(${cTranslateY}px) scale(${cScale})`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            {subCenter ? (
              <div
                style={{
                  fontSize: isVertical ? 20 : 22,
                  fontWeight: 800,
                  letterSpacing: 4,
                  textTransform: 'uppercase',
                  color: warnaAksen,
                  marginBottom: 18,
                  textAlign: 'center',
                }}
              >
                {subCenter}
              </div>
            ) : null}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'center',
                gap: isVertical ? '10px 10px' : '12px 14px',
                lineHeight: 1.38,
                textAlign: 'center',
              }}
            >
              {parts.map((part, pIdx) => {
                if (part.startsWith('==') && part.endsWith('==')) {
                  const phrase = part.slice(2, -2).trim();
                  const myIdx = hlCounter++;
                  const startF = 16 + myIdx * 18;
                  const sweepPct = interpolate(
                    frame,
                    [startF, startF + 16],
                    [0, 100],
                    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
                  );

                  return (
                    <span
                      key={pIdx}
                      style={{
                        position: 'relative',
                        display: 'inline-block',
                        fontSize: textFontSize,
                        fontWeight: 900,
                        padding: '2px 12px',
                        borderRadius: 10,
                        color: '#ffffff',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {phrase}
                      <span
                        style={{
                          position: 'absolute',
                          inset: 0,
                          fontSize: textFontSize,
                          fontWeight: 900,
                          padding: '2px 12px',
                          borderRadius: 10,
                          backgroundColor: warnaAksen,
                          color: '#020617',
                          whiteSpace: 'nowrap',
                          clipPath: `inset(0 ${100 - sweepPct}% 0 0)`,
                          boxShadow: `0 0 24px ${warnaAksen}66`,
                        }}
                      >
                        {phrase}
                      </span>
                    </span>
                  );
                }

                const words = part.trim().split(/\s+/).filter(Boolean);
                return words.map((w, wIdx) => (
                  <span
                    key={`${pIdx}-${wIdx}`}
                    style={{
                      display: 'inline-block',
                      fontSize: textFontSize,
                      fontWeight: 700,
                      color: '#f1f5f9',
                    }}
                  >
                    {w}
                  </span>
                ));
              })}
            </div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

const SubtitleOverlay: React.FC<{
  captions: CaptionGroup[];
  warnaAksen: string;
}> = ({ captions, warnaAksen }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;

  if (!captions || captions.length === 0) {
    return null;
  }

  const active = captions.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame
  );
  if (!active || active.words.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: isVertical ? 44 : 140,
        right: isVertical ? 44 : 140,
        bottom: isVertical ? 120 : 54,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(2, 6, 23, 0.74)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 18,
          padding: isVertical ? '12px 22px' : '12px 28px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: isVertical ? '6px 12px' : '6px 14px',
          boxShadow: '0 12px 32px rgba(0,0,0,0.65)',
        }}
      >
        {active.words.map((w, idx) => {
          const isSpoken = frame >= w.startFrame && frame <= w.endFrame;
          const isPassed = frame > w.endFrame;
          return (
            <span
              key={idx}
              style={{
                fontFamily: 'sans-serif',
                fontSize: isVertical ? 34 : 36,
                fontWeight: 800,
                lineHeight: 1.25,
                color: isSpoken
                  ? warnaAksen
                  : isPassed
                    ? '#ffffff'
                    : 'rgba(255,255,255,0.60)',
                transform: isSpoken ? 'scale(1.09)' : 'scale(1)',
                textShadow: isSpoken
                  ? `0 0 18px ${warnaAksen}88, 0 4px 12px rgba(0,0,0,0.95)`
                  : '0 3px 10px rgba(0,0,0,0.95)',
                display: 'inline-block',
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const MyVideo: React.FC<VideoProps> = ({
  bgm,
  fullVo,
  captions,
  slides,
  warnaAksen,
}) => {
  const hasVoice = Boolean(fullVo || slides.some((s) => Boolean(s.vo)));
  const accent = warnaAksen || '#facc15';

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
            <SlideView slide={slide} index={index} warnaAksen={accent} />
          </Series.Sequence>
        ))}
      </Series>
      <SubtitleOverlay captions={captions || []} warnaAksen={accent} />
    </AbsoluteFill>
  );
};
