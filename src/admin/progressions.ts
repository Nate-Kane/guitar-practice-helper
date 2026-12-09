export type ProgressionMood = 'happy' | 'sad' | 'wistful' | 'wild' | 'joker';
export type ProgressionTone = 'bright' | 'dark';

/** One bar. Two chords share the bar; one chord fills it. */
export type ProgressionBar = readonly string[];

export type Progression = {
  id: string;
  mood: ProgressionMood;
  /** Rank on the card, so a chart can be matched back to the paper copy. */
  rank: string;
  tone: ProgressionTone;
  bars: readonly ProgressionBar[];
};

export const PROGRESSION_MOODS: { id: ProgressionMood; label: string }[] = [
  { id: 'happy', label: 'Happy' },
  { id: 'sad', label: 'Sad' },
  { id: 'wistful', label: 'Wistful' },
  { id: 'wild', label: 'Wild' },
  { id: 'joker', label: 'Jokers' },
];

export const PROGRESSION_TONES: { id: ProgressionTone; label: string }[] = [
  { id: 'bright', label: 'Bright' },
  { id: 'dark', label: 'Dark' },
];

const card = (
  mood: ProgressionMood,
  rank: string,
  tone: ProgressionTone,
  bars: readonly ProgressionBar[]
): Progression => ({
  id: `${mood}-${rank.toLowerCase()}`,
  mood,
  rank,
  tone,
  bars,
});

/**
 * Chord charts only. The drawings and the printed card titles stay on the
 * paper cards. Each entry is the chords, the mood, the rank, and bright or dark.
 */
export const PROGRESSIONS: readonly Progression[] = [
  card('happy', '2', 'bright', [['G'], ['C'], ['G'], ['G'], ['G'], ['C'], ['G'], ['G']]),
  card('happy', '3', 'bright', [['C'], ['D'], ['G'], ['C'], ['C'], ['D'], ['G'], ['D']]),
  card('happy', '4', 'bright', [['C'], ['F'], ['D'], ['G'], ['C'], ['F'], ['D'], ['G']]),
  card('happy', '5', 'bright', [['A'], ['A', 'E'], ['A'], ['A', 'E'], ['C'], ['C', 'G'], ['C'], ['C', 'G']]),
  card('happy', '6', 'bright', [['F'], ['A'], ['C'], ['F'], ['E'], ['F'], ['E'], ['A']]),
  card('happy', '7', 'bright', [['C'], ['C', 'G'], ['E'], ['E', 'D'], ['C'], ['C', 'G'], ['E'], ['E', 'D']]),
  card('happy', '8', 'bright', [['G', 'C'], ['A', 'D'], ['A'], ['B'], ['B', 'Em'], ['C'], ['C', 'D']]),
  card('happy', '9', 'bright', [['D', 'A'], ['Bm'], ['G', 'A'], ['F#'], ['G', 'A'], ['Bm', 'C'], ['G', 'A'], ['D']]),
  card('happy', '10', 'bright', [['G', 'C'], ['G', 'C'], ['G', 'C'], ['C', 'G'], ['Em', 'G'], ['Em', 'A'], ['C']]),
  card('happy', 'J', 'bright', [['F'], ['Bb'], ['F'], ['Bb'], ['Am'], ['Dm'], ['G'], ['C', 'C7']]),
  card('happy', 'Q', 'bright', [['A', 'Bm'], ['E', 'D'], ['E', 'D'], ['A', 'E7'], ['A', 'Bm'], ['E', 'D'], ['A', 'E']]),
  card('happy', 'K', 'bright', [['A', 'E'], ['Fm', 'D7'], ['A', 'G'], ['A', 'E'], ['A', 'E'], ['Fm', 'D7'], ['A', 'G'], ['A']]),
  card('happy', 'A', 'bright', [['D'], ['D7'], ['G', 'F#'], ['Bm'], ['C'], ['C7'], ['F', 'E'], ['A']]),

  card('sad', '2', 'dark', [['Am'], ['Am'], ['Em'], ['Dm'], ['Am'], ['Am'], ['Em'], ['Dm']]),
  card('sad', '3', 'dark', [['C'], ['Em'], ['Am'], ['C'], ['Am'], ['Em'], ['Am'], ['Am']]),
  card('sad', '4', 'dark', [['Em'], ['Bm'], ['Dm'], ['Am'], ['Em'], ['Bm'], ['Dm'], ['Am']]),
  card('sad', '5', 'dark', [['Dm'], ['Am'], ['Dm'], ['Am'], ['C', 'Dm'], ['Am', 'G'], ['Em'], ['F']]),
  card('sad', '6', 'dark', [['Am'], ['Bm'], ['Em'], ['Em7'], ['Am'], ['Bm'], ['Em'], ['E']]),
  card('sad', '7', 'dark', [['Bm'], ['C'], ['Bm'], ['Em'], ['Em'], ['C'], ['Em'], ['B']]),
  card('sad', '8', 'dark', [['Em'], ['Em'], ['Dm7'], ['E'], ['Em'], ['Em7'], ['Dm'], ['Am']]),
  card('sad', '9', 'dark', [['Amaj7'], ['Am'], ['Amaj7'], ['F#m'], ['Cmaj7'], ['Em'], ['Cmaj7'], ['Em']]),
  card('sad', '10', 'dark', [['Am', 'Em'], ['Am', 'Em'], ['Bb', 'F'], ['Am'], ['Am', 'Em'], ['Bb', 'Dm'], ['G']]),
  card('sad', 'J', 'dark', [['Bm'], ['Am7'], ['C'], ['Cmaj7'], ['Gm'], ['F'], ['F'], ['Am7']]),
  card('sad', 'Q', 'dark', [['Am', 'Dm'], ['Am'], ['C', 'F'], ['Am', 'G'], ['Bb', 'F'], ['Am', 'E7'], ['Am']]),
  card('sad', 'K', 'dark', [['Am', 'Am7'], ['Fmaj7'], ['Am', 'Am7'], ['C', 'G'], ['Em', 'Em7'], ['Am'], ['Em', 'Em7'], ['Bb', 'A']]),
  card('sad', 'A', 'dark', [['B', 'Cmaj7'], ['Am', 'Em'], ['Am', 'Em'], ['Bm'], ['B', 'Cmaj7'], ['Am', 'Em'], ['Am', 'Em'], ['Em7']]),

  card('wistful', '2', 'bright', [['C'], ['Am'], ['A', 'G'], ['D'], ['C'], ['Am'], ['G'], ['D']]),
  card('wistful', '3', 'bright', [['G'], ['Am'], ['A'], ['C'], ['G'], ['Am'], ['G'], ['Am'], ['C'], ['C']]),
  card('wistful', '4', 'dark', [['Cmaj7'], ['Cmaj7'], ['Am'], ['E'], ['Cmaj7'], ['E'], ['E'], ['E']]),
  card('wistful', '5', 'bright', [['Cmaj7'], ['Fmaj7'], ['Cmaj7'], ['Fmaj7'], ['Em'], ['A', 'F'], ['F', 'G']]),
  card('wistful', '6', 'dark', [['F'], ['Fmaj7'], ['Em'], ['Am', 'Em'], ['F'], ['Fmaj7'], ['G'], ['G', 'Em']]),
  card('wistful', '7', 'bright', [['Cmaj7'], ['Cmaj7', 'Em'], ['Am'], ['Am', 'Em'], ['Fmaj7'], ['Fmaj7', 'Em'], ['Fmaj7'], ['Fmaj7', 'G']]),
  card('wistful', '8', 'dark', [['G'], ['Am', 'Em'], ['Em7'], ['Dm7', 'Am'], ['Am7'], ['Am7', 'C'], ['Am7', 'C'], ['Bbmaj7', 'Dm7']]),
  card('wistful', '9', 'dark', [['Dm7'], ['Gm7'], ['Dm7'], ['Gm7'], ['Bmaj7'], ['Gm7'], ['Am7'], ['A7']]),
  card('wistful', '10', 'dark', [['Em7'], ['A'], ['Em7'], ['A'], ['A7'], ['Fmaj7'], ['Fmaj7'], ['Bbmaj7', 'A']]),
  card('wistful', 'J', 'bright', [['A', 'Amaj7'], ['Em7'], ['A', 'Amaj7'], ['Em7'], ['G'], ['C', 'Cmaj7'], ['Fmaj7'], ['Bb', 'Bbmaj7']]),
  card('wistful', 'Q', 'dark', [['Dm7'], ['Bbmaj7', 'Gm'], ['Dm7'], ['Am'], ['Gm', 'F'], ['Am', 'Bb'], ['Gm'], ['A']]),
  card('wistful', 'K', 'bright', [['Cmaj7', 'E7'], ['Fmaj7'], ['Em7', 'Am7'], ['Fmaj7', 'G'], ['Cmaj7'], ['Cmaj7', 'E7'], ['Fmaj7'], ['Bb', 'Dm'], ['G']]),
  card('wistful', 'A', 'bright', [['D', 'Dmaj7'], ['Dm7'], ['F', 'G'], ['C'], ['C7', 'F'], ['F', 'Em'], ['Fmaj7'], ['Fmaj7']]),

  card('wild', '2', 'dark', [['G'], ['G7'], ['C'], ['Em'], ['G'], ['G7'], ['C'], ['Em']]),
  card('wild', '3', 'dark', [['E7', 'Am'], ['E7', 'Am'], ['E'], ['E7'], ['E7', 'Am'], ['E7', 'Am'], ['E']]),
  card('wild', '4', 'bright', [['E7'], ['A7'], ['D7'], ['G'], ['E7'], ['A7'], ['D7'], ['G']]),
  card('wild', '5', 'bright', [['Em', 'A7'], ['Em'], ['Em', 'A7'], ['G'], ['G'], ['B'], ['C', 'G'], ['C', 'B'], ['E']]),
  card('wild', '6', 'bright', [['F', 'E'], ['Am'], ['F', 'C'], ['E', 'C7'], ['F', 'G'], ['Am'], ['F', 'C'], ['G7']]),
  card('wild', '7', 'dark', [['E', 'F'], ['Am'], ['Am', 'G'], ['Dm'], ['E', 'F'], ['E', 'Am'], ['E', 'B7'], ['E']]),
  card('wild', '8', 'bright', [['G'], ['G', 'D7'], ['G'], ['G', 'D7'], ['C'], ['C'], ['Em', 'Am'], ['C', 'D7']]),
  card('wild', '9', 'dark', [['Bm'], ['Bm', 'F#'], ['Am'], ['Am', 'E'], ['Em', 'G'], ['F#', 'Am'], ['Em', 'G'], ['F#']]),
  card('wild', '10', 'dark', [['G', 'A7'], ['Bb', 'Am'], ['Gm', 'F'], ['Am'], ['G', 'A7'], ['Bb', 'Am'], ['Gm', 'F'], ['C']]),
  card('wild', 'J', 'bright', [['G', 'Dm'], ['G'], ['G', 'Dm'], ['G'], ['Bb', 'Fm'], ['G'], ['Bb', 'Fm'], ['Bb']]),
  card('wild', 'Q', 'dark', [['A', 'Bb'], ['A'], ['A', 'Bb'], ['Dm', 'Bb'], ['F', 'Am'], ['Dm', 'Bb'], ['A']]),
  card('wild', 'K', 'dark', [['A7'], ['C', 'Bb'], ['A7', 'G'], ['F'], ['A7'], ['G', 'Bb'], ['F'], ['E']]),
  card('wild', 'A', 'dark', [['D', 'Dm'], ['A'], ['D', 'Dm'], ['A', 'Am'], ['E', 'E7'], ['Am'], ['E', 'E7'], ['Gm', 'A7']]),

  card('joker', 'Bright', 'bright', [['F#', 'F'], ['A'], ['C', 'D'], ['Bb', 'A'], ['G'], ['G', 'F#'], ['F'], ['G']]),
  card('joker', 'Dark', 'dark', [['F#m'], ['F'], ['Dm', 'Am'], ['Bb'], ['Gm'], ['F#'], ['Bm', 'A'], ['D']]),
];
