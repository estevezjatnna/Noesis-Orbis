import React from 'react';
import { Compass } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction
}) => {
  return (
    <div className="border border-[#C5A46D]/25 bg-[#101827]/40 dark:bg-[#101827]/60 rounded-xl p-10 text-center flex flex-col items-center justify-center my-4">
      <div className="w-12 h-12 rounded-full border border-[#C5A46D]/40 flex items-center justify-center text-[#C5A46D] mb-4">
        <Compass className="w-6 h-6" />
      </div>
      <h3 className="text-xl font-semibold text-[#C5A46D] mb-1">{title}</h3>
      <p className="text-sm text-[#687080] max-w-md mb-5">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-medium text-sm hover:brightness-110 transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
