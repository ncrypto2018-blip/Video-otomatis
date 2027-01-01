import React from 'react';
import { CalculateMetadataFunction, Composition } from 'remotion';
import { MyVideo, VideoProps } from './MyVideo';

const defaultData: VideoProps = {
  kategori: 'EDUKASI KEUANGAN',
  warnaAksen: '#10b981',
  bgm: '',
  fullVo: '',
  slides: [
    {
      judul: 'Gaji Selalu Habis di Tengah Bulan?',
      isi: 'Coba terapkan aturan 50 30 20 ini agar keuanganmu tetap aman.',
      bg: '',
      vo: '',
      durationInFrames: 120,
    },
  ],
};

const calculateMetadata: CalculateMetadataFunction<VideoProps> = ({
  props,
}) => {
  const totalFrames = props.slides.reduce(
    (sum, s) => sum + (s.durationInFrames || 120),
    0
  );
  return {
    durationInFrames: Math.max(90, totalFrames),
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="YouTube"
        component={MyVideo}
        durationInFrames={480}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={defaultData}
        calculateMetadata={calculateMetadata}
      />

      <Composition
        id="Reels"
        component={MyVideo}
        durationInFrames={480}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={defaultData}
        calculateMetadata={calculateMetadata}
      />
    </>
  );
};
