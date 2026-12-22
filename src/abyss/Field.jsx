import { useId } from 'react';

export const INPUT =
  'w-full rounded-lg border border-[#a9c4c4] bg-white px-3 py-2.5 text-os-reading focus-visible:border-os-text';

/** Champ avec son libellé et son aide, reliés pour les lecteurs d'écran. */
const Field = ({ label, hint, warn, as: Tag = 'input', className = '', ...props }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <Tag id={id} aria-describedby={hint ? `${id}-aide` : undefined} className={INPUT} {...props} />
      {hint && (
        <p id={`${id}-aide`} className={`mt-1.5 text-[13px] ${warn ? 'text-[#8a4b12]' : 'text-os-body'}`}>
          {hint}
        </p>
      )}
    </div>
  );
};

export default Field;
