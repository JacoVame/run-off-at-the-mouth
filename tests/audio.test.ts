// FA-1, FA-2, FA-7 (spec docs/spec/FA-audio.md): the playlist is the approved one, the files are what the manifest
// says, they are plain OGG Vorbis 44.1 kHz stereo at a nominal 128 kbps without pictures, and the playback volume
// only ever lowers a track to the target.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { PLAYLIST, TARGET_LUFS, trackVolume } from '../src/lib/audio.ts';

// The table approved by the author on 2026-12-07 (album order FA-D1 a, remix kept FA-D2).
const APPROVED: [string, string, string, string][] = [
  ['Remote', 'Sub Rosa', "All God's Creatures Are Animals", 'by-sa/3.0'],
  ['Remote', 'Sub Rosa', 'Where Some Are Lost, Others Are Found', 'by-sa/3.0'],
  ['Remote', 'Sub Rosa', 'Old Oaks and New Borns', 'by-sa/3.0'],
  ['Remote', 'Sub Rosa', 'Sub Rosa', 'by-sa/3.0'],
  ['Remote', 'Sub Rosa', 'The End of Winter', 'by-sa/3.0'],
  ['Björn & Gorden', 'Electrr', 'II', 'by-nc-sa/3.0'],
  ['Björn & Gorden', 'Electrr', 'III', 'by-nc-sa/3.0'],
  ['Björn & Gorden', 'Electrr', 'IV', 'by-nc-sa/3.0'],
  ['Björn & Gorden', 'Electrr', 'V', 'by-nc-sa/3.0'],
  ['Björn & Gorden', 'Electrr', 'VI', 'by-nc-sa/3.0'],
  ['Björn & Gorden', 'Electrr', 'II (The Starry Tides Remix)', 'by-nc-sa/3.0'],
  ['Dream Youth', 'Thus restoring it', 'Endurance', 'by-nc-sa/3.0'],
  ['Dream Youth', 'Thus restoring it', 'A / P', 'by-nc-sa/4.0'],
  ['Dream Youth', 'Thus restoring it', 'Genetics', 'by-nc-sa/3.0'],
  ['Dream Youth', 'Thus restoring it', 'Sin Miedo', 'by-nc-sa/3.0'],
];

const file = (src: string) => readFileSync(`public${src}`);

test('FA-1 · playlist = approved tracks, in the approved order, with full provenance', () => {
  assert.deepEqual(PLAYLIST.map((t) => [t.artist, t.album, t.title, t.license]), APPROVED);
  for (const t of PLAYLIST) {
    assert.match(t.page, /^https:\/\/freemusicarchive\.org\/music\//, t.src);
    assert.match(t.sha256Mp3, /^[0-9a-f]{64}$/, t.src);
    assert.match(t.sha256Ogg, /^[0-9a-f]{64}$/, t.src);
  }
});

test('FA-1 · public/audio holds exactly the playlist files, with the manifest bytes and sha256', () => {
  assert.deepEqual(readdirSync('public/audio').map((f) => `/audio/${f}`).sort(), PLAYLIST.map((t) => t.src).sort());
  for (const t of PLAYLIST) {
    const b = file(t.src);
    assert.equal(b.length, t.bytes, t.src);
    assert.equal(createHash('sha256').update(b).digest('hex'), t.sha256Ogg, t.src);
  }
});

/** First two Ogg packets of a Vorbis stream (identification and comment headers), from the first pages. */
function vorbisHeaders(b: Buffer): Buffer[] {
  const packets: Buffer[] = [];
  let cur: Buffer[] = [];
  let off = 0;
  while (off < b.length && packets.length < 2) {
    assert.equal(b.toString('latin1', off, off + 4), 'OggS', 'Ogg page capture pattern');
    const nSeg = b[off + 26];
    const lacing = b.subarray(off + 27, off + 27 + nSeg);
    let p = off + 27 + nSeg;
    for (const len of lacing) {
      cur.push(b.subarray(p, p + len));
      p += len;
      if (len < 255) { packets.push(Buffer.concat(cur)); cur = []; if (packets.length === 2) break; }
    }
    off = p;
  }
  return packets;
}

test('FA-2 · every file is OGG Vorbis, 44.1 kHz, stereo, nominal 128 kbps, no embedded picture; total ≤ 55 MB', () => {
  let total = 0;
  for (const t of PLAYLIST) {
    const b = file(t.src);
    total += b.length;
    const [id, comment] = vorbisHeaders(b);
    assert.equal(id[0], 1, `${t.src}: identification header`);
    assert.equal(id.toString('latin1', 1, 7), 'vorbis', t.src);
    assert.equal(id[11], 2, `${t.src}: channels`);
    assert.equal(id.readUInt32LE(12), 44100, `${t.src}: sample rate`);
    assert.equal(id.readInt32LE(20), 128000, `${t.src}: nominal bitrate`);
    assert.equal(comment[0], 3, `${t.src}: comment header`);
    assert.ok(!/METADATA_BLOCK_PICTURE|COVERART/i.test(comment.toString('latin1')), `${t.src}: embedded picture`);
  }
  assert.ok(total <= 55e6, `total ${total} bytes`);
});

test('FA-7 · playback volume lowers louder tracks to the target and never raises quieter ones', () => {
  assert.equal(TARGET_LUFS, -16);
  for (const t of PLAYLIST) {
    const v = trackVolume(t.lufs);
    assert.ok(v > 0 && v <= 1, t.src);
    const played = t.lufs + 20 * Math.log10(v);
    if (t.lufs > TARGET_LUFS) assert.ok(Math.abs(played - TARGET_LUFS) <= 1, `${t.src}: ${played.toFixed(2)} LUFS`);
    else assert.equal(v, 1, t.src);
  }
  assert.equal(trackVolume(-10), 0.501);
  assert.equal(trackVolume(-20), 1);
});
