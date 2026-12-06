// Site audio (spec F4c, R8 / D3; wiring F4c-e). No track yet: the music is a later phase.
// While AUDIO_TRACK is null the audio control renders nothing. Playback only ever starts on the reader's press.
export interface AudioTrack {
  src: string; // self-hosted file under /audio/
  title: string;
}

// AUDIO_FIXTURE=1 is set only by the Playwright "dev-fixture" web server: it turns the control on with a test track
// whose bytes the test itself serves (page.route), so nothing is published. Never set in builds (check-dist verifies).
const FIXTURE: AudioTrack = { src: '/audio/__fixture__.wav', title: 'Traccia di prova (silenzio)' };

export const AUDIO_TRACK: AudioTrack | null = process.env.AUDIO_FIXTURE === '1' ? FIXTURE : null;
