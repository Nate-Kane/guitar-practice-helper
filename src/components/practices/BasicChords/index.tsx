import { FC, useEffect, useState } from 'react';
import { Practice } from '../../../types/practice';
import { BASIC_CHORDS, ChordShape } from './chordData';
import ChordChart from './ChordChart';
import FingerLegend from './FingerLegend';

interface BasicChordsProps {
  practice?: Practice;
  chords?: ChordShape[];
  heading?: string;
  description?: string;
  /** Low string on the left. Guitar diagrams use 6. */
  stringCount?: number;
}

const BasicChords: FC<BasicChordsProps> = ({
  chords = BASIC_CHORDS,
  heading,
  description,
  stringCount = 6,
}) => {
  const [enlargedIndex, setEnlargedIndex] = useState<number | null>(null);
  const enlargedChord = enlargedIndex === null ? null : chords[enlargedIndex] ?? null;

  const showNeighbor = (direction: -1 | 1) => {
    setEnlargedIndex((current) => {
      if (current === null || chords.length === 0) return current;
      return (current + direction + chords.length) % chords.length;
    });
  };

  useEffect(() => {
    if (enlargedIndex === null) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setEnlargedIndex(null);
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        setEnlargedIndex((current) => {
          if (current === null || chords.length === 0) return current;
          return (current + direction + chords.length) % chords.length;
        });
      }
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [enlargedIndex, chords.length]);

  return (
    <div className="w-full space-y-6">
      {(heading || description) && (
        <div>
          {heading && <h2 className="text-xl font-bold text-amber-900">{heading}</h2>}
          {description && (
            <p className="text-amber-800 text-sm md:text-base mt-1 max-w-2xl">{description}</p>
          )}
        </div>
      )}

      <div className="rounded-lg border border-amber-900/20 bg-stone-50 shadow-sm p-4 sm:p-6 md:p-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {chords.map((chord, index) => (
            <button
              key={`${chord.name}-${index}`}
              type="button"
              onClick={() => setEnlargedIndex(index)}
              className="cursor-pointer rounded-lg p-2 -m-2 transition-colors hover:bg-amber-900/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-900 focus-visible:ring-offset-2"
              aria-label={`Enlarge ${chord.name} chord chart`}
            >
              <ChordChart chord={chord} stringCount={stringCount} />
            </button>
          ))}
          <FingerLegend />
        </div>
      </div>

      {enlargedChord && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setEnlargedIndex(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${enlargedChord.name} chord chart enlarged`}
            className="flex w-full max-w-xl items-center gap-2 sm:gap-3"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => showNeighbor(-1)}
              aria-label="Previous chord"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-stone-50 text-amber-900 shadow hover:bg-amber-100"
            >
              <ChevronIcon direction="left" />
            </button>
            <div className="relative min-w-0 flex-1 rounded-lg bg-stone-50 border border-amber-900/20 shadow-xl p-6 sm:p-8">
              <button
                type="button"
                onClick={() => setEnlargedIndex(null)}
                aria-label="Close enlarged chord chart"
                className="absolute top-3 right-4 text-3xl leading-none text-amber-900/50 hover:text-amber-900 cursor-pointer transition-colors"
              >
                &times;
              </button>
              <ChordChart chord={enlargedChord} size="large" stringCount={stringCount} />
              <p className="mt-4 text-center text-sm text-amber-800/80">
                Click outside or press Esc to close
              </p>
            </div>
            <button
              type="button"
              onClick={() => showNeighbor(1)}
              aria-label="Next chord"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-stone-50 text-amber-900 shadow hover:bg-amber-100"
            >
              <ChevronIcon direction="right" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const ChevronIcon: FC<{ direction: 'left' | 'right' }> = ({ direction }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.25"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-5 w-5"
    aria-hidden="true"
  >
    <path d={direction === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
  </svg>
);

export default BasicChords;
