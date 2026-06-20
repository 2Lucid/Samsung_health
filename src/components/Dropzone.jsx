import React, { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, FileArchive } from 'lucide-react';

/**
 * Zone drag & drop : accepte un .zip OU des .csv en vrac (+ dossier jsons).
 */
export default function Dropzone({ onFiles, compact = false }) {
  const [over, setOver] = useState(false);
  const inputRef = useRef(null);
  const dirRef = useRef(null);

  const collectFromItems = useCallback(async (dt) => {
    // Supporte le drop d'un dossier complet (entries) si possible
    const files = [];
    if (dt.items && dt.items.length && dt.items[0].webkitGetAsEntry) {
      const entries = [];
      for (const item of dt.items) {
        const entry = item.webkitGetAsEntry?.();
        if (entry) entries.push(entry);
      }
      if (entries.some((e) => e?.isDirectory)) {
        for (const e of entries) await walkEntry(e, files);
        return files;
      }
    }
    return Array.from(dt.files || []);
  }, []);

  const handleDrop = useCallback(
    async (e) => {
      e.preventDefault();
      setOver(false);
      const files = await collectFromItems(e.dataTransfer);
      if (files.length) onFiles(files);
    },
    [collectFromItems, onFiles],
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      className={`relative ${compact ? '' : 'w-full'}`}
    >
      <motion.div
        animate={{
          borderColor: over ? 'rgba(158,255,0,0.6)' : 'rgba(255,255,255,0.10)',
          backgroundColor: over ? 'rgba(158,255,0,0.04)' : 'rgba(255,255,255,0.02)',
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-colors ${
          compact ? 'gap-2 p-4' : 'gap-4 p-12'
        }`}
        onClick={() => inputRef.current?.click()}
      >
        <motion.div
          animate={over ? { y: -4, scale: 1.05 } : { y: 0, scale: 1 }}
          className={`flex items-center justify-center rounded-2xl bg-lime/10 ${compact ? 'h-10 w-10' : 'h-16 w-16'}`}
        >
          {over ? (
            <FileArchive className={compact ? 'h-5 w-5 text-lime' : 'h-8 w-8 text-lime'} />
          ) : (
            <UploadCloud className={compact ? 'h-5 w-5 text-lime' : 'h-8 w-8 text-lime'} />
          )}
        </motion.div>

        {!compact && (
          <>
            <div className="space-y-1">
              <p className="font-display text-lg font-semibold text-white">
                Glisse ton export Samsung Health ici
              </p>
              <p className="text-sm text-white/45">
                le fichier <span className="num text-lime">.zip</span> de l'export, ou les{' '}
                <span className="num text-cyan">.csv</span> en vrac
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              <button
                className="rounded-lg bg-white/5 px-4 py-2 font-medium text-white/80 transition hover:bg-white/10"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
              >
                Choisir un fichier
              </button>
              <button
                className="rounded-lg bg-white/5 px-4 py-2 font-medium text-white/80 transition hover:bg-white/10"
                onClick={(e) => {
                  e.stopPropagation();
                  dirRef.current?.click();
                }}
              >
                Choisir un dossier
              </button>
            </div>
          </>
        )}
        {compact && <p className="text-xs text-white/50">Réimporter / mettre à jour</p>}
      </motion.div>

      <input
        ref={inputRef}
        type="file"
        accept=".zip,.csv"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length) onFiles(files);
          e.target.value = '';
        }}
      />
      <input
        ref={dirRef}
        type="file"
        webkitdirectory=""
        directory=""
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length) onFiles(files);
          e.target.value = '';
        }}
      />
    </div>
  );
}

// Parcourt récursivement une entrée drag&drop (dossier)
async function walkEntry(entry, out, path = '') {
  if (entry.isFile) {
    await new Promise((resolve) => {
      entry.file((file) => {
        // conserve le chemin relatif pour identifier jsons/
        Object.defineProperty(file, 'webkitRelativePath', {
          value: path + entry.name,
          configurable: true,
        });
        out.push(file);
        resolve();
      }, resolve);
    });
  } else if (entry.isDirectory) {
    const reader = entry.createReader();
    await new Promise((resolve) => {
      const readBatch = () => {
        reader.readEntries(async (entries) => {
          if (!entries.length) return resolve();
          for (const e of entries) await walkEntry(e, out, path + entry.name + '/');
          readBatch();
        }, resolve);
      };
      readBatch();
    });
  }
}
