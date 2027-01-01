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

  // Animasi background zoom & pan
  const zoom = interpolate(frame, [0, dur], [1.0, 1.14], {
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, [0, dur], [index % 2 === 0 ? -16 : 16, 0], {
    extrapolateRight: 'clamp',
  });

  // Transisi layar masuk/keluar
  const enterOpacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const exitProgress = interpolate(frame, [dur - 12, dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slideOpacity = Math.min(enterOpacity, 1 - exitProgress);

  // Cahaya latar bergerak
  const orbX = Math.sin(frame / 26) * 55;
  const orbY = Math.cos(frame / 32) * 40;

  // Progress bar atas
  const progressPct = interpolate(frame, [0, dur], [0, 100], {
    extrapolateRight: 'clamp',
  });

  // Animasi Kartu Utama (meluncur dari bawah + efek spring + keluar ke kiri)
  const cardSpring = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 120 },
  });
  const floatY = Math.sin(frame / 18) * 5;
  const cardY =
    interpolate(cardSpring, [0, 1], [150, 0]) - exitProgress * 70 + floatY;
  const cardX = exitProgress * -110;
  const cardScale =
    interpolate(cardSpring, [0, 1], [0.86, 1]) - exitProgress * 0.06;
  const cardRotate =
    interpolate(cardSpring, [0, 1], [2.2, 0]) - exitProgress * 2;
  const cardOpacity =
    interpolate(frame, [4, 14], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) *
    (1 - exitProgress);

  // Deteksi angka persen di judul (misal 50%, 30%, 20%) untuk meteran animasi
  const pctMatch = slide.judul.match(/(\d+)\s*%/);
  const percentTarget = pctMatch
    ? Math.min(100, Math.max(0, parseInt(pctMatch[1], 10)))
    : null;
  const animatedPct =
    percentTarget !== null
      ? Math.round(
          interpolate(frame, [12, 38], [0, percentTarget], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        )
      : 0;
  const meterWidth =
    percentTarget !== null
      ? interpolate(frame, [12, 40], [0, percentTarget], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : interpolate(frame, [10, 32], [0, 100], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  // Pecah kata judul & isi (filter spasi ganda)
  const judulWords = slide.judul.trim().split(/\s+/).filter(Boolean);
  const isiWords = slide.isi.trim().split(/\s+/).filter(Boolean);

  const activeWordFloat = interpolate(
    frame,
    [16, Math.max(26, dur - 14)],
    [0, isiWords.length],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  // Animasi sub-kartu penjelasan di dalam kartu utama
  const innerCardSpring = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 15, stiffness: 130, overshootClamping: true },
  });
  const innerCardY = interpolate(innerCardSpring, [0, 1], [36, 0]);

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
            'linear-gradient(180deg, rgba(15,23,42,0.72) 0%, rgba(15,23,42,0.85) 55%, rgba(15,23,42,0.96) 100%)',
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
          background: `radial-gradient(circle, ${warnaAksen}40 0%, transparent 70%)`,
          transform: `translate(${orbX}px, ${orbY}px)`,
        }}
      />

      {/* Equalizer dekorasi latar bawah */}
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
            28 +
            Math.abs(Math.sin(frame / 14 + idx * 0.65)) *
              (isVertical ? 95 : 70);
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

      {/* Progress bar slide di bagian atas */}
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

      {/* Kontainer Kartu Animasi Utama */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isVertical ? '140px 52px 175px' : '90px 140px 120px',
        }}
      >
        <div
          style={{
            width: isVertical ? '100%' : '84%',
            maxWidth: isVertical ? 960 : 1380,
            boxSizing: 'border-box',
            backgroundColor: 'rgba(15, 23, 42, 0.78)',
            border: `2px solid ${warnaAksen}80`,
            borderRadius: 40,
            padding: isVertical ? '48px 40px' : '44px 58px',
            boxShadow: `0 28px 70px rgba(0,0,0,0.55), 0 0 40px ${warnaAksen}22`,
            opacity: cardOpacity,
            transform: `translate(${cardX}px, ${cardY}px) scale(${cardScale}) rotate(${cardRotate}deg)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Garis aksen atas kartu */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 8,
              background: `linear-gradient(90deg, transparent, ${warnaAksen}, transparent)`,
            }}
          />

          {/* Header Badge di dalam kartu */}
          <div
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: isVertical ? 28 : 22,
              gap: 12,
            }}
          >
            <span
              style={{
                backgroundColor: warnaAksen,
                padding: '10px 24px',
                borderRadius: 999,
                fontSize: isVertical ? 24 : 20,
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
                backgroundColor: 'rgba(255,255,255,0.14)',
                border: '1px solid rgba(255,255,255,0.2)',
                padding: '10px 20px',
                borderRadius: 999,
                fontSize: isVertical ? 24 : 20,
                fontWeight: 700,
              }}
            >
              0{index + 1} / 0{total}
            </span>
          </div>

          {/* Kartu Mini Persentase / Garis Aksen Animasi */}
          {percentTarget !== null ? (
            <div
              style={{
                width: '100%',
                backgroundColor: 'rgba(255,255,255,0.06)',
                border: `1px solid ${warnaAksen}44`,
                borderRadius: 24,
                padding: isVertical ? '18px 24px' : '14px 24px',
                marginBottom: isVertical ? 28 : 22,
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    fontSize: isVertical ? 22 : 18,
                    fontWeight: 700,
                    color: 'rgba(255,255,255,0.75)',
                    letterSpacing: 1.2,
                  }}
                >
                  ALOKASI PORSI
                </span>
                <span
                  style={{
                    fontSize: isVertical ? 44 : 38,
                    fontWeight: 900,
                    color: warnaAksen,
                  }}
                >
                  {animatedPct}%
                </span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: 14,
                  borderRadius: 99,
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${meterWidth}%`,
                    height: '100%',
                    backgroundColor: warnaAksen,
                    borderRadius: 99,
                    boxShadow: `0 0 16px ${warnaAksen}`,
                  }}
                />
              </div>
            </div>
          ) : (
            <div
              style={{
                width: `${meterWidth}%`,
                maxWidth: 260,
                height: 6,
                borderRadius: 99,
                backgroundColor: warnaAksen,
                marginBottom: isVertical ? 28 : 22,
                boxShadow: `0 0 14px ${warnaAksen}`,
              }}
            />
          )}

          {/* Judul dengan animasi kata tanpa bertabrakan */}
          <h1
            style={{
              fontSize: isVertical ? 58 : 64,
              fontWeight: 800,
              textAlign: 'center',
              lineHeight: 1.22,
              margin: '0 0 30px 0',
              width: '100%',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: isVertical ? '8px 16px' : '8px 18px',
              textShadow: '0 4px 18px rgba(0,0,0,0.45)',
            }}
          >
            {judulWords.map((word, wIdx) => {
              const wProg = spring({
                frame: Math.max(0, frame - 6 - wIdx * 3),
                fps,
                config: { damping: 16, stiffness: 160, overshootClamping: true },
              });
              const wY = interpolate(wProg, [0, 1], [28, 0]);
              return (
                <span
                  key={wIdx}
                  style={{
                    display: 'inline-block',
                    opacity: wProg,
                    transform: `translateY(${wY}px)`,
                  }}
                >
                  {word}
                </span>
              );
            })}
          </h1>

          {/* Sub-kartu Penjelasan */}
          <div
            style={{
              width: '100%',
              boxSizing: 'border-box',
              backgroundColor: 'rgba(255, 255, 255, 0.07)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              borderLeft: `6px solid ${warnaAksen}`,
              borderRadius: 24,
              padding: isVertical ? '28px 30px' : '24px 36px',
              opacity: innerCardSpring,
              transform: `translateY(${innerCardY}px)`,
            }}
          >
            <p
              style={{
                fontSize: isVertical ? 34 : 30,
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
                          : 'rgba(255,255,255,0.45)',
                      fontWeight: isCurrent ? 800 : 600,
                      transform: isCurrent ? 'scale(1.04)' : 'scale(1)',
                      display: 'inline-block',
                    }}
                  >
                    {word}
                  </span>
                );
              })}
            </p>
          </div>
        </div>
      </AbsoluteFill>

      {/* Gelombang suara aktif saat ada narasi */}
      {hasVoice ? (
        <div
          style={{
            position: 'absolute',
            bottom: isVertical ? 90 : 40,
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
            const h = 10 + Math.abs(Math.sin(frame / 3.5 + bIdx * 0.8)) * 30;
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
      {bgm ? (
        <Audio
          src={staticFile(bgm)}
          volume={hasVoice ? 0.1 : 0.18}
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
