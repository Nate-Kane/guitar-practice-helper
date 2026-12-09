import { FC, useCallback, useMemo, useState } from 'react';
import FolderCard from '../sharedPracticeComponents/FolderCard';

const TIME_SIGNATURES = ['4/4', '3/4', '6/8'] as const;
type TimeSignature = (typeof TIME_SIGNATURES)[number];

const BEATS_BY_TIME_SIGNATURE: Record<TimeSignature, string[]> = {
  '4/4': ['1', '+', '2', '+', '3', '+', '4', '+'],
  '3/4': ['1', '+', '2', '+', '3', '+'],
  '6/8': ['1', '+', '2', '+', '3', '+', '4', '+', '5', '+', '6', '+'],
};

/** Numbered counts are the pulses. "+" is the subdivision after each one. */
const isPulse = (label: string) => label !== '+';

const generatePattern = (count: number, previous?: boolean[]): boolean[] => {
  let pattern: boolean[] = [];
  let attempts = 0;

  do {
    pattern = Array.from({ length: count }, () => Math.random() < 0.5);
    attempts += 1;
  } while (
    (!pattern.some(Boolean) ||
      (previous &&
        previous.length === count &&
        previous.every((active, index) => active === pattern[index]))) &&
    attempts < 12
  );

  // Guarantee at least one strum if randomness kept failing
  if (!pattern.some(Boolean)) {
    pattern[Math.floor(Math.random() * count)] = true;
  }

  return pattern;
};

const HandDrawnCircle = ({ seed }: { seed: number }) => {
  const rotation = (seed % 5) * 17 - 28;
  // Wobblier path variants so neighboring circles don't look identical
  const paths = [
    'M 49 6 C 61 5, 74 8, 84 18 C 93 27, 97 40, 96 52 C 95 66, 88 80, 74 89 C 62 96, 46 98, 34 93 C 20 87, 9 74, 6 58 C 3 42, 8 26, 20 16 C 30 8, 40 6, 49 6 Z',
    'M 51 7 C 66 4, 82 11, 90 24 C 97 36, 98 50, 94 63 C 89 78, 76 90, 60 95 C 46 99, 30 96, 18 86 C 8 77, 4 60, 7 46 C 10 30, 22 14, 38 9 C 43 7, 47 7, 51 7 Z',
    'M 47 8 C 59 5, 78 7, 88 19 C 96 29, 99 45, 95 58 C 91 74, 78 88, 62 93 C 48 97, 32 94, 20 84 C 10 75, 5 58, 8 43 C 11 27, 24 12, 40 8 C 43 7, 45 8, 47 8 Z',
    'M 53 9 C 68 6, 85 14, 92 28 C 98 40, 96 56, 90 68 C 83 82, 68 93, 52 95 C 36 97, 20 90, 12 76 C 5 64, 4 48, 10 34 C 16 20, 32 9, 46 8 C 49 8, 51 8, 53 9 Z',
  ];
  const d = paths[seed % paths.length];
  const roughId = `strum-rough-${seed}`;
  const chalkId = `strum-chalk-${seed}`;

  return (
    <svg
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-[-6%] h-[112%] w-[112%] text-amber-900"
      aria-hidden="true"
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <defs>
        {/* Distort edges so the outline isn't geometrically clean */}
        <filter id={roughId} x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035 0.045"
            numOctaves="3"
            seed={seed * 11 + 5}
            result="warp"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="warp"
            scale="4.2"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        {/* Finer displacement — breaks the stroke into a chalky/pencil grain */}
        <filter id={chalkId} x="-35%" y="-35%" width="170%" height="170%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.75 0.9"
            numOctaves="3"
            seed={seed * 3 + 2}
            result="grain"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="grain"
            scale="1.8"
            xChannelSelector="R"
            yChannelSelector="B"
          />
        </filter>
      </defs>

      <g filter={`url(#${roughId})`}>
        {/* Light brand cream/yellow wash */}
        <path d={d} fill="#fdfaf0" stroke="none" />
        {/* Soft under-pass — wider, faded */}
        <path
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeOpacity="0.22"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${chalkId})`}
        />
        {/* Main pencil stroke */}
        <path
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeOpacity="0.88"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${chalkId})`}
        />
      </g>
    </svg>
  );
};

const choiceButtonClass = (isSelected: boolean) =>
  `inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-colors h-9 px-4 cursor-pointer ${
    isSelected
      ? 'bg-amber-900 text-stone-50 shadow'
      : 'bg-zinc-800 text-stone-50 border border-amber-800/40 hover:bg-zinc-700'
  }`;

/** Pulses (1, 2, 3…) are downbeats. "+" is the upbeat after each one. */
type BeatFocus = 'downbeats' | 'upbeats';

const patternForFocus = (beatLabels: string[], focus: BeatFocus): boolean[] =>
  beatLabels.map((label) => (focus === 'downbeats' ? isPulse(label) : !isPulse(label)));

const beatName = (labels: string[], index: number): string => {
  const label = labels[index];
  if (isPulse(label)) return label;
  const pulse = [...labels.slice(0, index)].reverse().find(isPulse);
  return `and of ${pulse}`;
};

const Strumming: FC = () => {
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const beats = useMemo(() => BEATS_BY_TIME_SIGNATURE[timeSignature], [timeSignature]);
  const [activeBeats, setActiveBeats] = useState<boolean[]>(() =>
    generatePattern(BEATS_BY_TIME_SIGNATURE['4/4'].length)
  );
  const [beatFocus, setBeatFocus] = useState<BeatFocus | null>(null);

  const handleTimeSignatureChange = (next: TimeSignature) => {
    if (next === timeSignature) return;
    setTimeSignature(next);
    setBeatFocus(null);
    setActiveBeats(generatePattern(BEATS_BY_TIME_SIGNATURE[next].length));
  };

  const showBeatFocus = (focus: BeatFocus) => {
    setBeatFocus(focus);
    setActiveBeats(patternForFocus(beats, focus));
  };

  const randomizePattern = useCallback(() => {
    setBeatFocus(null);
    setActiveBeats((previous) => generatePattern(beats.length, previous));
  }, [beats.length]);

  const toggleBeat = (index: number) => {
    setBeatFocus(null);
    setActiveBeats((current) => {
      const next = beats.map((_, beatIndex) => Boolean(current[beatIndex]));
      next[index] = !next[index];
      return next;
    });
  };

  const activeBeatLabels = beats.filter((_, index) => activeBeats[index]).join(', ');
  const compact = beats.length > 8;

  return (
    <FolderCard title="Practice a strumming pattern">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-amber-900">Time</h3>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Time signature">
              {TIME_SIGNATURES.map((option) => {
                const isSelected = timeSignature === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleTimeSignatureChange(option)}
                    className={choiceButtonClass(isSelected)}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={beatFocus === 'downbeats'}
              onClick={() => showBeatFocus('downbeats')}
              className={choiceButtonClass(beatFocus === 'downbeats')}
            >
              Downbeats
            </button>
            <button
              type="button"
              aria-pressed={beatFocus === 'upbeats'}
              onClick={() => showBeatFocus('upbeats')}
              className={choiceButtonClass(beatFocus === 'upbeats')}
            >
              Upbeats
            </button>
            <button
              type="button"
              onClick={randomizePattern}
              className={choiceButtonClass(false)}
            >
              Random pattern
            </button>
          </div>
        </div>

        <div className="border-t border-amber-800/20 pt-4">
          <p className="text-sm font-semibold text-amber-900">Click a count to strum on it</p>
          <div
            className={`mt-4 flex flex-nowrap items-center justify-center ${
              compact ? 'gap-x-0.5 sm:gap-x-1.5 md:gap-x-2 lg:gap-x-3' : 'gap-x-1.5 sm:gap-x-3 md:gap-x-4'
            }`}
            aria-label={`Strum on: ${activeBeatLabels || 'none'}`}
          >
            {beats.map((label, index) => {
              const isActive = Boolean(activeBeats[index]);
              const isPlus = label === '+';
              const name = beatName(beats, index);
              return (
                <button
                  key={`${timeSignature}-${index}`}
                  type="button"
                  aria-pressed={isActive}
                  aria-label={isActive ? `Strum on ${name}` : `Skip ${name}`}
                  onClick={() => toggleBeat(index)}
                  className={`relative flex shrink-0 cursor-pointer items-center justify-center rounded-md font-bold tabular-nums text-amber-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-900/40 ${
                    compact
                      ? 'h-6 w-6 sm:h-10 sm:w-10 md:h-12 md:w-12 lg:h-14 lg:w-14'
                      : 'h-9 w-9 sm:h-14 sm:w-14 md:h-[4.25rem] md:w-[4.25rem]'
                  }`}
                >
                  {isActive && <HandDrawnCircle seed={index} />}
                  {isPlus ? (
                    <svg
                      viewBox="0 0 24 24"
                      className={`relative z-10 ${
                        compact ? 'h-3.5 w-3.5 sm:h-5 sm:w-5 md:h-6 md:w-6' : 'h-5 w-5 sm:h-7 sm:w-7 md:h-8 md:w-8'
                      }`}
                      aria-hidden="true"
                    >
                      <path
                        d="M12 3.25v17.5M3.25 12h17.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : (
                    <span
                      className={`relative z-10 ${
                        compact ? 'text-xs sm:text-lg md:text-2xl' : 'text-base sm:text-2xl md:text-3xl'
                      }`}
                    >
                      {label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
    </FolderCard>
  );
};

export default Strumming;
