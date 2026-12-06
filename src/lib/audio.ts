// Site audio (spec F4c, R8 / D3). No track yet: the music is a later phase.
// While AUDIO_TRACK is null the audio control renders nothing. Playback only ever starts on the reader's press.
export interface AudioTrack {
  src: string; // self-hosted file under /audio/
  title: string;
}
export const AUDIO_TRACK: AudioTrack | null = null;
