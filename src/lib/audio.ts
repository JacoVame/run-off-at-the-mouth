// Site audio (spec docs/spec/FA-audio.md; wiring F4c-e, R8 / D3). Three whole Creative Commons albums chosen by the
// author (2026-12-07), self-hosted as OGG Vorbis under public/audio/, played in this order in a loop (FA-D1 a).
// Playback only ever starts on the reader's press. The files are the FMA MP3s transcoded, nothing else (CC 4.0
// §2(a)(4), CC 3.0 §3); loudness is evened out at playback time only, by lowering louder tracks (FA-D3 b, FA-7).
export interface AudioTrack {
  src: string; // self-hosted file under /audio/
  artist: string;
  album: string;
  title: string;
  page: string; // the track's page on Free Music Archive, where its licence was read (2026-12-07)
  license: string; // Creative Commons code, e.g. "by-nc-sa/3.0"
  lufs: number; // EBU R128 integrated loudness of the OGG (ffmpeg ebur128)
  seconds: number;
  bytes: number;
  sha256Mp3: string; // the source file as downloaded from FMA
  sha256Ogg: string; // the published file
}

/** Playback loudness target (FA-7, approved 2026-12-07). */
export const TARGET_LUFS = -16;

/** Playback volume for a track: louder tracks are lowered to the target; quieter ones play at 1 (never raised). */
export function trackVolume(lufs: number, target = TARGET_LUFS): number {
  return Math.round(Math.min(1, 10 ** ((target - lufs) / 20)) * 1000) / 1000;
}

const LICENSE_NAMES: Record<string, string> = {
  'by-sa/3.0': 'CC BY-SA 3.0',
  'by-nc-sa/3.0': 'CC BY-NC-SA 3.0',
  'by-nc-sa/4.0': 'CC BY-NC-SA 4.0',
};
export const licenseName = (code: string): string => LICENSE_NAMES[code] ?? code;
export const licenseUrl = (code: string): string => `https://creativecommons.org/licenses/${code}/`;

export const PLAYLIST: AudioTrack[] = [
  { src: "/audio/remote-sub-rosa-01.ogg", artist: "Remote", album: "Sub Rosa", title: "All God's Creatures Are Animals",
    page: "https://freemusicarchive.org/music/Remote/Sub_Rosa/01_All_Gods_Creatures_Are_Animals/",
    license: "by-sa/3.0", lufs: -13.3, seconds: 401.5, bytes: 5353244,
    sha256Mp3: "41f895bf3458af82d3b27343b82adbd39a5d5b7833428edcbc4cd2f445e81bfa",
    sha256Ogg: "1d794e4191b4e218f0eecd4de3a712822ba2bd1fe19c950b4a1552bf3b10dbea" },
  { src: "/audio/remote-sub-rosa-02.ogg", artist: "Remote", album: "Sub Rosa", title: "Where Some Are Lost, Others Are Found",
    page: "https://freemusicarchive.org/music/Remote/Sub_Rosa/02_Where_Some_Are_Lost_Others_Are_Found/",
    license: "by-sa/3.0", lufs: -16.2, seconds: 489.0, bytes: 6811950,
    sha256Mp3: "a3cd8e8053176040073b28f1096d19300fb16ee7d5c138d88391c278377409b0",
    sha256Ogg: "ef47a3703c8957abd44a779829cc1c868e4c9b106180f94b3c4b0ecc33b54950" },
  { src: "/audio/remote-sub-rosa-03.ogg", artist: "Remote", album: "Sub Rosa", title: "Old Oaks and New Borns",
    page: "https://freemusicarchive.org/music/Remote/Sub_Rosa/03_Old_Oaks_And_New_Borns/",
    license: "by-sa/3.0", lufs: -16.4, seconds: 268.5, bytes: 4390791,
    sha256Mp3: "c0679c5e7c72ea7db8c2c93b0ef58476c3bcce511384d3f9fafb7de30ed23e6c",
    sha256Ogg: "36c7b47edd0a0f38a2addfec60a07fc5d71dfdeecd05b993ae363375dada040c" },
  { src: "/audio/remote-sub-rosa-04.ogg", artist: "Remote", album: "Sub Rosa", title: "Sub Rosa",
    page: "https://freemusicarchive.org/music/Remote/Sub_Rosa/04_Sub_Rosa/",
    license: "by-sa/3.0", lufs: -13.8, seconds: 387.0, bytes: 5301265,
    sha256Mp3: "0ccf929b34d5e0862793e969527f9f8b7fe05e35d215f979ccfeb39a34231e8f",
    sha256Ogg: "c89e733d2a05c6133722fa9b1048568d9f7d64f5d843d6872f0cb6e01a5f33c3" },
  { src: "/audio/remote-sub-rosa-05.ogg", artist: "Remote", album: "Sub Rosa", title: "The End of Winter",
    page: "https://freemusicarchive.org/music/Remote/Sub_Rosa/05_The_End_Of_Winter/",
    license: "by-sa/3.0", lufs: -13.1, seconds: 248.0, bytes: 3424401,
    sha256Mp3: "0daa49cb73fa73fcbcc488be03fa8dd678d62c5055bc66920a0390c84e574809",
    sha256Ogg: "a0eee297a4441137d2e6b2751fd87ee39675ab2c75162f6ac040ee486318fa1c" },
  { src: "/audio/bjorn-gorden-electrr-01.ogg", artist: "Björn & Gorden", album: "Electrr", title: "II",
    page: "https://freemusicarchive.org/music/Bjrn__Gorden/Electrr/bjoern_and_gorden__electrr__01/",
    license: "by-nc-sa/3.0", lufs: -7.8, seconds: 192.0, bytes: 2705536,
    sha256Mp3: "3ae777fa4155cedfe0c8f3f3b4c7acb4fa516b5beb312b7b5d0e19d0dc847cc5",
    sha256Ogg: "a3baea9520a22d5ed257f4d51e186ef40ae0f7e9a1b4a2c657aa3897f21faffc" },
  { src: "/audio/bjorn-gorden-electrr-02.ogg", artist: "Björn & Gorden", album: "Electrr", title: "III",
    page: "https://freemusicarchive.org/music/Bjrn__Gorden/Electrr/bjoern_and_gorden__electrr__02/",
    license: "by-nc-sa/3.0", lufs: -9.0, seconds: 162.0, bytes: 2099070,
    sha256Mp3: "cccc05611eb5f04bbcab8974088344a67a04baebef98c666705dfe909828fa65",
    sha256Ogg: "da6f12acdc88d79f766948d05b1987e36504ea8f1c6f83f7762270ce65693e64" },
  { src: "/audio/bjorn-gorden-electrr-03.ogg", artist: "Björn & Gorden", album: "Electrr", title: "IV",
    page: "https://freemusicarchive.org/music/Bjrn__Gorden/Electrr/bjoern_and_gorden__electrr__03/",
    license: "by-nc-sa/3.0", lufs: -8.9, seconds: 145.7, bytes: 1990164,
    sha256Mp3: "909b4f19a098009594cd80bad26b04e058b2794025f5e6503134fce5ae4a8ba1",
    sha256Ogg: "42a78d90583c8bcfb3103de70028a2aa63952e60713a783a88920e6b9f1e283f" },
  { src: "/audio/bjorn-gorden-electrr-04.ogg", artist: "Björn & Gorden", album: "Electrr", title: "V",
    page: "https://freemusicarchive.org/music/Bjrn__Gorden/Electrr/bjoern_and_gorden__electrr__04/",
    license: "by-nc-sa/3.0", lufs: -10.4, seconds: 148.5, bytes: 1979670,
    sha256Mp3: "9a2d8451596768f14c17d7571db62916e4360b023e42d49b4f3ef643d99bae3c",
    sha256Ogg: "7e5e37f33611c7dfcf6221f114f70f7690cd0ac11da31387efff7bb62642744f" },
  { src: "/audio/bjorn-gorden-electrr-05.ogg", artist: "Björn & Gorden", album: "Electrr", title: "VI",
    page: "https://freemusicarchive.org/music/Bjrn__Gorden/Electrr/bjoern_and_gorden__electrr__05/",
    license: "by-nc-sa/3.0", lufs: -11.7, seconds: 206.5, bytes: 2860397,
    sha256Mp3: "589db67a1ca56d513bdd203636ed145b8165eb0837ffe74cac0ecef0e4f3c2bc",
    sha256Ogg: "bc3c926beeb562e43ed6493259d26003867ca576b93eb8f5c96ed664d72b8221" },
  { src: "/audio/bjorn-gorden-electrr-06.ogg", artist: "Björn & Gorden", album: "Electrr", title: "II (The Starry Tides Remix)",
    page: "https://freemusicarchive.org/music/Bjrn__Gorden/Electrr/bjoern_and_gorden__electrr__06/",
    license: "by-nc-sa/3.0", lufs: -19.6, seconds: 112.3, bytes: 1587338,
    sha256Mp3: "e02f837a5a3b2b7ffba86b902571d23147b9c2e98d84cf480c5ef04f047750d6",
    sha256Ogg: "2e13277835cc96404c95fd3ec57137c592c79f9eb0201a7de3b4de11c6a506bd" },
  { src: "/audio/dream-youth-thus-restoring-it-01.ogg", artist: "Dream Youth", album: "Thus restoring it", title: "Endurance",
    page: "https://freemusicarchive.org/music/Dream_Youth/Thus_restoring_it/Dream_Youth_-_Thus_Restoring_It_-_Endurance_CC-BY-NC-SA/",
    license: "by-nc-sa/3.0", lufs: -7.2, seconds: 236.9, bytes: 3565617,
    sha256Mp3: "d9612d22d721c3eb0af879fbf0d9ac8b4f505213c19ef4fa310c22d762df88ef",
    sha256Ogg: "23c6e6912be85f5dbbc3bd2113156016f9e9944bbe89096488755762a37166c5" },
  { src: "/audio/dream-youth-thus-restoring-it-02.ogg", artist: "Dream Youth", album: "Thus restoring it", title: "A / P",
    page: "https://freemusicarchive.org/music/Dream_Youth/Thus_restoring_it/Dream_Youth_-_Thus_Restoring_It_-_02_A_-_P/",
    license: "by-nc-sa/4.0", lufs: -7.6, seconds: 264.4, bytes: 3813007,
    sha256Mp3: "c8f2cca57fa77f430146ce2d6f5e5accdd083c37ef8e3dad280e2c71bcd6b5c3",
    sha256Ogg: "be7f672decc5ab5412c801c587d384f88d51aee288ca488f4f0c06a9270002ab" },
  { src: "/audio/dream-youth-thus-restoring-it-03.ogg", artist: "Dream Youth", album: "Thus restoring it", title: "Genetics",
    page: "https://freemusicarchive.org/music/Dream_Youth/Thus_restoring_it/Dream_Youth_-_Thus_Restoring_It_-_03_Genetics/",
    license: "by-nc-sa/3.0", lufs: -10.2, seconds: 268.3, bytes: 3659618,
    sha256Mp3: "fc80111f23398e5c20d947f12e7e180f9138adbf7abe20c9b80dcab14e6124ff",
    sha256Ogg: "1af178e15a19d3e23ed07ad030547666c284ac63a1ffc56946a1b64348e3a958" },
  { src: "/audio/dream-youth-thus-restoring-it-04.ogg", artist: "Dream Youth", album: "Thus restoring it", title: "Sin Miedo",
    page: "https://freemusicarchive.org/music/Dream_Youth/Thus_restoring_it/Dream_Youth_-_Thus_Restoring_It_-_04_Sin_Miedo/",
    license: "by-nc-sa/3.0", lufs: -10.7, seconds: 351.6, bytes: 4266329,
    sha256Mp3: "b7f7751a2b592bd9a8685a5d72678db17cb08d61cf85dbc2ac56b01f2ae1cf7a",
    sha256Ogg: "4de5d79fd77737525e91e836ec6cfc84b10c49239c8795dda49210a2fa0fe776" },
];

// AUDIO_FIXTURE=1 is set only by the Playwright "dev-fixture" web server: it swaps in three short test tracks whose
// bytes the test itself serves (page.route), so nothing extra is published. Never set in builds (check-dist verifies).
const fixture = (n: number, lufs: number): AudioTrack => ({
  src: `/audio/__fixture__-${n}.wav`, artist: 'Prova', album: 'Fixture', title: `Traccia di prova ${n} (silenzio)`,
  page: 'https://freemusicarchive.org/', license: 'by-sa/3.0', lufs, seconds: 3, bytes: 0, sha256Mp3: '', sha256Ogg: '',
});
const FIXTURE: AudioTrack[] = [fixture(1, -10), fixture(2, -16), fixture(3, -20)];

export const AUDIO_PLAYLIST: AudioTrack[] = process.env.AUDIO_FIXTURE === '1' ? FIXTURE : PLAYLIST;
