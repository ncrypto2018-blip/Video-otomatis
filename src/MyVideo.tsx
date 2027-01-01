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
  fullVo: string;
  slides: SlideItem[];
};

const SlideView: React.FC<{
  slide: SlideItem;
  index: number;
  total: number;
  kategori: string;
  warnaAksen: string;
  hasVoice: boolean;
}> = ({ slide, index, total, kategori, warnaAksen, hasVoice }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const dur = slide.durationInFrames || 120;

  const zoom = interpolate(frame, [0, dur], [1.0, 1.14], {
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, [0, dur], [index % 2 === 0 ? -12 : 12, 0], {
    extrapolateRight: 'clamp',
  });

  const enterOpacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const exitOpacity = interpolate(frame, [dur - 10, dur], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slideOpacity = Math.min(enterOpacity, exitOpacity);

  const orbX = Math.sin(frame / 28) * 55;
  const orbY = Math.cos(frame / 34) * 40;

  const progressPct = interpolate(frame, [0, dur], [0, 100], {
    extrapolateRight: 'clamp',
  });

  const judulWords = slide.judul.split(' ');
  const isiWords = slide.isi.split(' ');
  const activeWordFloat = interpolate(
    frame,
    [14, Math.max(24, dur - 14)],
    [0, isiWords.length],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const cardScale = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0f172a',
        color: 'white',
        fontFamily: 'sans-serif',
        opacity: slideOpacity,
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
            transform: `scale(${zoom}) translateX(${panX}px)`,
          }}
        />
      ) : null}

      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(15,23,42,0.72) 0%, rgba(15,23,42,0.84) 55%, rgba(15,23,42,0.95) 100%)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: isVertical ? '18%' : '12%',
          left: '50%',
          width: isVertical ? 680 : 760,
          height: isVertical ? 680 : 760,
          marginLeft: isVertical ? -340 : -380,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${warnaAksen}38 0%, transparent 70%)`,
          transform: `translate(${orbX}px, ${orbY}px)`,
        }}
      />

      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: isVertical ? 60 : 140,
          right: isVertical ? 60 : 140,
          height: isVertical ? 140 : 110,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 14,
          opacity: 0.16,
        }}
      >
        {Array.from({ length: 14 }).map((_, idx) => {
          const barH =
            28 + Math.abs(Math.sin(frame / 14 + idx * 0.65)) * (isVertical ? 95 : 70);
          return (
            <div
              key={idx}
              style={{
                flex: 1,
                height: barH,
                backgroundColor: warnaAksen,
                borderTopLeftRadius: 8,
                borderTopRightRadius: 8,
              }}
            />
          );
        })}
      </div>

      {slide.vo ? <Audio src={staticFile(slide.vo)} volume={1} /> : null}

      <div
        style={{
          position: 'absolute',
          top: isVertical ? 88 : 48,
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
              height: 9,
              borderRadius: 99,
              backgroundColor: 'rgba(255,255,255,0.22)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width:
                  i < index ? '100%' : i === index ? `${progressPct}%` : '0%',
                backgroundColor: i <= index ? warnaAksen : 'transparent',
                borderRadius: 99,
              }}
            />
          </div>
        ))}
      </div>

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isVertical ? '140px 64px 180px' : '90px 140px 130px',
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
              padding: '10px 26px',
              borderRadius: 999,
              fontSize: isVertical ? 26 : 22,
              fontWeight: 800,
              letterSpacing: 1.5,
              textTransform: 'uppercase',
              boxShadow: `0 8px 24px ${warnaAksen}55`,
            }}
          >
            {kategori}
          </span>
          <span
            style={{
              backgroundColor: 'rgba(255,255,255,0.16)',
              padding: '10px 20px',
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
            fontSize: isVertical ? 66 : 74,
            fontWeight: 800,
            textAlign: 'center',
            lineHeight: 1.18,
            margin: '0 0 38px 0',
            maxWidth: isVertical ? '100%' : '86%',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: isVertical ? '10px 18px' : '10px 20px',
            textShadow: '0 6px 24px rgba(0,0,0,0.5)',
          }}
        >
          {judulWords.map((word, wIdx) => {
            const wScale = spring({
              frame: Math.max(0, frame - wIdx * 3),
              fps,
              config: { damping: 12, stiffness: 180 },
            });
            return (
              <span
                key={wIdx}
                style={{
                  display: 'inline-block',
                  transform: `scale(${wScale})`,
                }}
              >
                {word}
              </span>
            );
          })}
        </h1>

        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            border: `1.5px solid ${warnaAksen}66`,
            borderRadius: 30,
            padding: isVertical ? '34px 36px' : '30px 46px',
            maxWidth: isVertical ? '98%' : '78%',
            transform: `scale(${cardScale})`,
            boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
          }}
        >
          <p
            style={{
              fontSize: isVertical ? 36 : 32,
              textAlign: 'center',
              lineHeight: 1.55,
              margin: 0,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '6px 12px',
            }}
          >
            {isiWords.map((word, wIdx) => {
              const isCurrent = Math.floor(activeWordFloat) === wIdx;
              const isPassed = wIdx < activeWordFloat;
              return (
                <span
                  key={wIdx}
                  style={{
                    color: isCurrent
                      ? warnaAksen
                      : isPassed
                        ? '#ffffff'
                        : 'rgba(255,255,255,0.42)',
                    fontWeight: isCurrent ? 800 : 600,
                    transform: isCurrent ? 'scale(1.07)' : 'scale(1)',
                    display: 'inline-block',
                  }}
                >
                  {word}
                </span>
              );
            })}
          </p>
        </div>
      </AbsoluteFill>

      {hasVoice ? (
        <div
          style={{
            position: 'absolute',
            bottom: isVertical ? 95 : 42,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 8,
            height: 44,
          }}
        >
          {Array.from({ length: 16 }).map((_, bIdx) => {
            const h =
              10 + Math.abs(Math.sin(frame / 3.5 + bIdx * 0.8)) * 30;
            return (
              <div
                key={bIdx}
                style={{
                  width: 6,
                  height: h,
                  borderRadius: 99,
                  backgroundColor: warnaAksen,
                  opacity: 0.9,
                }}
              />
            );
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const MyVideo: React.FC<VideoProps> = ({
  kategori,
  warnaAksen,
  bgm,
  fullVo,
  slides,
}) => {
  const hasVoice = Boolean(fullVo || slides.some((s) => Boolean(s.vo)));

  return (
    <AbsoluteFill style={{ backgroundColor: '#0f172a' }}>
      {bgm ? <Audio src={staticFile(bgm)} volume={0.14} loop /> : null}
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
              total={slides.length}
              kategori={kategori}
              warnaAksen={warnaAksen}
              hasVoice={hasVoice}
            />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
