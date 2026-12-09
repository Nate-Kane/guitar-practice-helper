import { FC, useEffect, useState } from 'react';
import DirectionsSection from './DirectionsSection';
import PracticeTipsSection from './PracticeTipsSection';

interface PracticeGuideProps {
  directions?: string;
  tips?: string[];
}

const PracticeGuide: FC<PracticeGuideProps> = ({ directions, tips }) => {
  const [isOpen, setIsOpen] = useState(false);
  const hasDirections = Boolean(directions);
  const hasTips = Boolean(tips && tips.length > 0);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (!hasDirections && !hasTips) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-9 cursor-pointer items-center gap-2 self-start rounded-lg bg-amber-900 px-4 text-sm font-medium text-stone-50 shadow hover:bg-amber-800 md:self-center"
      >
        <InfoIcon />
        Directions
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/45 px-4 py-8 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Directions"
            className="mx-auto flex max-w-[720px] flex-col gap-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-stone-50 px-4 text-sm font-medium text-amber-900 shadow hover:bg-amber-100"
              >
                Close
              </button>
            </div>
            {hasDirections && <DirectionsSection directions={directions!} />}
            {hasTips && <PracticeTipsSection tips={tips!} />}
          </div>
        </div>
      )}
    </>
  );
};

const InfoIcon: FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4 w-4"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </svg>
);

export default PracticeGuide;
