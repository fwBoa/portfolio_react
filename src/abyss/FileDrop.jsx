import { useRef, useState } from 'react';

/**
 * Zone où choisir, déposer ou coller un fichier. `children` : son libellé.
 * Avec `multiple`, `onFile` reçoit la liste des fichiers.
 */
const FileDrop = ({ accept, label, disabled, multiple = false, onFile, children }) => {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const take = (files) => files.length > 0 && onFile(multiple ? [...files] : files[0]);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current.click()}
        onPaste={(event) => take(event.clipboardData.files)}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          take(event.dataTransfer.files);
        }}
        className={`flex min-h-[84px] w-full items-center gap-4 rounded-xl border-[1.5px] border-dashed p-3 text-left transition-colors duration-200 hover:border-os-text hover:bg-os-surface disabled:opacity-45 ${
          over ? 'border-os-text bg-os-surface' : 'border-[#a9c4c4]'
        }`}
      >
        {children}
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        aria-label={label}
        onChange={(event) => {
          take(event.target.files);
          event.target.value = ''; // reprendre le même fichier reste possible
        }}
      />
    </>
  );
};

export default FileDrop;
