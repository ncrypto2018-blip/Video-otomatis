import React from 'react';
import { Composition } from 'remotion';
import { MyVideo, VideoProps } from './MyVideo';

const defaultData: VideoProps = {
  kategori: 'Tips Konten',
  judul: 'Bikin Video Otomatis Langsung dari HP!',
  isi: 'Cukup isi form di GitHub lewat HP, video MP4 langsung jadi otomatis.',
  warnaAksen: '#3b82f6',
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="YouTube"
        component={MyVideo}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={defaultData}
      />

      <Composition
        id="Reels"
        component={MyVideo}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={defaultData}
      />
    </>
  );
};
