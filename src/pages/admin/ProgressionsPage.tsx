import { FC, ReactNode, useEffect, useMemo, useState } from 'react';
import { BTN_PRIMARY } from '../../admin/ui';
import {
  PROGRESSIONS,
  PROGRESSION_MOODS,
  PROGRESSION_TONES,
  Progression,
  ProgressionMood,
  ProgressionTone,
} from '../../admin/progressions';

const moodLabel = (mood: ProgressionMood) =>
  PROGRESSION_MOODS.find((item) => item.id === mood)?.label ?? mood;

const toneLabel = (tone: ProgressionTone) => (tone === 'bright' ? 'Bright' : 'Dark');

const suitLabel = (progression: Progression) =>
  progression.mood === 'joker' ? 'Joker' : moodLabel(progression.mood);

const chartTitle = (progression: Progression) =>
  `${suitLabel(progression)} · ${toneLabel(progression.tone)}`;

const FEELINGS_KEY = 'progression-feelings';

const loadFeelings = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(FEELINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    );
  } catch {
    return {};
  }
};

const filterButtonClass = (isSelected: boolean) =>
  `inline-flex h-9 cursor-pointer items-center rounded-lg px-3 text-sm font-medium transition-colors ${
    isSelected
      ? 'bg-amber-900 text-stone-50 shadow'
      : 'border border-amber-900/30 bg-white text-amber-900 hover:bg-amber-100'
  }`;

const splitChord = (chord: string) => {
  const match = chord.match(/^([A-G])([#b]?)(.*)$/);
  if (!match) return { letter: chord, accidental: '', quality: '' };
  const accidental = match[2] === 'b' ? '♭' : match[2] === '#' ? '♯' : '';
  return { letter: match[1], accidental, quality: match[3] };
};

const ChordName: FC<{ chord: string }> = ({ chord }) => {
  const { letter, accidental, quality } = splitChord(chord);
  return (
    <span className="inline-flex w-[3.35em] items-start whitespace-nowrap leading-none">
      <span className="text-[1.15em] font-semibold">{letter}</span>
      {accidental && <span className="text-[0.62em] font-semibold">{accidental}</span>}
      {quality && <span className="text-[0.55em] font-semibold tracking-tight">{quality}</span>}
    </span>
  );
};

const ProgressionBars: FC<{ progression: Progression; large?: boolean }> = ({ progression, large = false }) => (
  <div className={large ? 'text-xl sm:text-3xl' : 'text-[15px]'}>
    {progression.bars.map((bar, index) => (
      <div
        key={`${progression.id}-${index}`}
        className="flex w-[6.9em] items-end border-b border-stone-50/35 pb-[0.12em] pt-[0.18em]"
      >
        <ChordName chord={bar[0]} />
        {bar[1] ? <ChordName chord={bar[1]} /> : <span className="w-[3.35em]" aria-hidden="true" />}
      </div>
    ))}
  </div>
);

const FeelingField: FC<{
  progression: Progression;
  value: string;
  large?: boolean;
  onChange: (value: string) => void;
}> = ({ progression, value, large = false, onChange }) => (
  <input
    value={value}
    onChange={(event) => onChange(event.target.value)}
    onBlur={(event) => onChange(event.target.value.trim())}
    placeholder="A feeling"
    aria-label={`Name for ${chartTitle(progression)}`}
    maxLength={48}
    className={`mt-2 w-full border-b border-stone-50/30 bg-transparent text-stone-50 placeholder:text-stone-50/40 focus:border-stone-50 focus:outline-none ${
      large ? 'text-sm sm:text-base' : 'text-xs'
    }`}
  />
);

const PlayingCard: FC<{
  progression: Progression;
  feeling: string;
  onFeelingChange: (value: string) => void;
  onOpen?: () => void;
  large?: boolean;
  children?: ReactNode;
}> = ({ progression, feeling, onFeelingChange, onOpen, large = false, children }) => {
  const bars = <ProgressionBars progression={progression} large={large} />;
  return (
    <div
      className={`relative flex w-fit max-w-full flex-col rounded-2xl text-stone-50 shadow-md ${
        progression.tone === 'bright' ? 'bg-amber-900' : 'bg-[#2a1d18]'
      } ${large ? 'px-4 py-4 sm:px-6 sm:py-5' : 'px-4 py-3'}`}
    >
      <div className="pointer-events-none absolute inset-2 rounded-xl border border-stone-50/30" aria-hidden="true" />
      <div className={`relative z-10 flex items-start ${large ? 'gap-3 sm:gap-6' : 'gap-3'}`}>
        <div className={`shrink-0 leading-none ${large ? 'w-28 sm:w-36' : 'w-24'}`}>
          <div className={`font-bold uppercase tracking-wide ${large ? 'text-base sm:text-xl' : 'text-xs'}`}>
            {suitLabel(progression)}
          </div>
          <div className={`mt-1 text-stone-50/60 ${large ? 'text-xs sm:text-sm' : 'text-[10px]'}`}>
            {toneLabel(progression.tone)}
          </div>
          <FeelingField
            progression={progression}
            value={feeling}
            large={large}
            onChange={onFeelingChange}
          />
        </div>
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="cursor-pointer rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-50/70"
            aria-label={`Enlarge ${chartTitle(progression)}`}
          >
            {bars}
          </button>
        ) : (
          bars
        )}
      </div>
      {children}
    </div>
  );
};

const ProgressionsPage: FC = () => {
  const [mood, setMood] = useState<ProgressionMood>('happy');
  const [tone, setTone] = useState<ProgressionTone>('bright');
  const [enlargedId, setEnlargedId] = useState<string | null>(null);
  const [feelings, setFeelings] = useState<Record<string, string>>(loadFeelings);

  useEffect(() => {
    localStorage.setItem(FEELINGS_KEY, JSON.stringify(feelings));
  }, [feelings]);

  const setFeeling = (id: string, value: string) => {
    setFeelings((current) => {
      const next = { ...current };
      if (value.trim() === '') delete next[id];
      else next[id] = value;
      return next;
    });
  };

  const visible = useMemo(
    () =>
      PROGRESSIONS.filter((progression) => progression.mood === mood && progression.tone === tone),
    [mood, tone]
  );

  const enlarged = visible.find((progression) => progression.id === enlargedId) ?? null;

  const randomize = () => {
    if (visible.length === 0) return;
    const pool = visible.filter((progression) => progression.id !== enlargedId);
    const choice = (pool.length > 0 ? pool : visible)[Math.floor(Math.random() * (pool.length > 0 ? pool.length : visible.length))];
    setEnlargedId(choice.id);
  };

  useEffect(() => {
    if (!enlarged) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setEnlargedId(null);
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [enlarged]);

  return (
    <main className="mx-auto w-full max-w-[1000px] px-4 pb-10">
      <div className="flex flex-col gap-4 pt-8 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-amber-900">Progressions</h1>
          <p className="mt-1 text-sm text-amber-800/80">
            {PROGRESSIONS.length} chord charts for your own practice. Filter by mood, or bright and dark, then open one.
          </p>
        </div>
        <button type="button" className={BTN_PRIMARY} onClick={randomize}>
          Randomize
        </button>
      </div>

      <div className="sticky top-0 z-30 -mx-4 space-y-3 border-b border-amber-900/10 bg-stone-50/95 px-4 py-3 backdrop-blur-sm">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Mood">
          {PROGRESSION_MOODS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={mood === item.id}
              className={filterButtonClass(mood === item.id)}
              onClick={() => setMood(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Bright or dark">
          {PROGRESSION_TONES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={tone === item.id}
              className={filterButtonClass(tone === item.id)}
              onClick={() => setTone(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-amber-800/70">
          {visible.length} {visible.length === 1 ? 'chart' : 'charts'}
        </p>
      </div>

      <div className="flex flex-wrap gap-3 pt-4">
        {visible.map((progression) => (
          <PlayingCard
            key={progression.id}
            progression={progression}
            feeling={feelings[progression.id] ?? ''}
            onFeelingChange={(value) => setFeeling(progression.id, value)}
            onOpen={() => setEnlargedId(progression.id)}
          />
        ))}
      </div>

      {enlarged && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setEnlargedId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${chartTitle(enlarged)} enlarged`}
            className="w-fit max-w-full"
            onClick={(event) => event.stopPropagation()}
          >
            <PlayingCard
              progression={enlarged}
              large
              feeling={feelings[enlarged.id] ?? ''}
              onFeelingChange={(value) => setFeeling(enlarged.id, value)}
            >
              <button
                type="button"
                onClick={() => setEnlargedId(null)}
                aria-label="Close enlarged progression"
                className="absolute top-2 right-3 z-20 cursor-pointer text-3xl leading-none text-stone-50/60 hover:text-stone-50"
              >
                &times;
              </button>
              <p className="relative z-10 mt-3 text-center text-xs text-stone-50/70 sm:text-sm">
                Click outside or press Esc to close
              </p>
            </PlayingCard>
          </div>
        </div>
      )}
    </main>
  );
};

export default ProgressionsPage;
