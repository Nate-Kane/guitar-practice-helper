import { FC, ReactNode } from 'react';

interface FolderCardProps {
  title: string;
  children: ReactNode;
  className?: string;
}

/**
 * A white practice card whose title is a folder tab joined to the body.
 * The tab overlaps the body's top border so the two read as one piece.
 */
const FolderCard: FC<FolderCardProps> = ({ title, children, className = '' }) => (
  <div className={`w-full ${className}`}>
    <h2 className="relative z-10 -mb-px inline-block max-w-full rounded-t-lg border border-b-white border-amber-800/40 bg-white px-5 py-2 text-xl font-bold text-amber-900">
      {title}
    </h2>
    <div className="relative z-0 -mt-px space-y-6 rounded-lg rounded-tl-none border border-amber-800/40 bg-white p-5 shadow-sm md:p-6">
      {children}
    </div>
  </div>
);

export default FolderCard;
