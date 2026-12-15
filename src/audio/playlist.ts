/**
 * The jukebox playlist. Files live in assets/music/N.mp3 and are bundled by Vite,
 * so nothing is downloaded until a track is actually played.
 * Titles and lengths come from the files' tags (checked when the files were added).
 */
export interface JukeboxTrack {
  /** 1-based position in the playlist and the file number. */
  number: number;
  title: string;
  artist: string;
  /** Approximate length in seconds, shown before the file has loaded. */
  seconds: number;
  url: string;
}

const files = import.meta.glob<string>('../../assets/music/*.mp3', { eager: true, query: '?url', import: 'default' });

function fileUrl(number: number): string {
  const key = Object.keys(files).find((path) => path.endsWith(`/${number}.mp3`));
  return key ? files[key] : '';
}

const ARTIST = 'Myuu';

const TRACK_LIST: ReadonlyArray<Omit<JukeboxTrack, 'url' | 'number'>> = [
  { title: 'Jingle Bells', artist: ARTIST, seconds: 98 },
  { title: 'Rudolph the Red-Nosed Reindeer', artist: ARTIST, seconds: 97 },
  { title: 'Silent Night', artist: ARTIST, seconds: 94 },
  { title: 'Santa Claus Is Coming to Town', artist: ARTIST, seconds: 106 },
  { title: 'What Child Is This', artist: ARTIST, seconds: 122 },
  { title: 'Angels We Have Heard on High', artist: ARTIST, seconds: 149 },
  { title: 'Carol of the Bells', artist: ARTIST, seconds: 163 },
  { title: 'Frosty the Snowman', artist: ARTIST, seconds: 142 },
  { title: 'God Rest Ye Merry Gentlemen', artist: ARTIST, seconds: 165 },
  { title: 'Let It Snow', artist: ARTIST, seconds: 75 },
  { title: 'All I Want for Christmas Is You', artist: ARTIST, seconds: 126 },
  { title: 'Dance of the Sugar Plum Fairy', artist: ARTIST, seconds: 135 },
  { title: 'Holiday Macabre', artist: ARTIST, seconds: 200 },
  { title: 'Krampus Is Here', artist: ARTIST, seconds: 251 },
  { title: "Santa's Tricks", artist: ARTIST, seconds: 267 },
  { title: 'Snow Wonders', artist: ARTIST, seconds: 188 },
  { title: 'The Birch (Knecht Ruprecht)', artist: ARTIST, seconds: 197 },
  { title: 'Underneath the Christmas Tree', artist: ARTIST, seconds: 300 },
  { title: 'Last Christmas', artist: ARTIST, seconds: 236 },
  { title: "You're a Mean One, Mr. Grinch", artist: ARTIST, seconds: 135 },
];

export const PLAYLIST: readonly JukeboxTrack[] = TRACK_LIST.map((track, index) => ({
  ...track,
  number: index + 1,
  url: fileUrl(index + 1),
}));

export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
