import React, { useRef, useState } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { inspectVideo } from '@/lib/discoverApi';
import { checkVideoMeta, formatBytes, validateVideoFile } from '@/lib/videoSpec';

/**
 * Picks a video file and checks it. Calls onChange({ file, inspected }) when it can be uploaded, onChange(null) otherwise.
 * The second argument is true while a chosen file is still being checked or was refused.
 */
export default function VideoFilePicker({ onChange, label = 'בחר קובץ וידאו' }) {
  const input = useRef(null);
  const latest = useRef(null);
  const [file, setFile] = useState(null);
  const [meta, setMeta] = useState(null);
  const [check, setCheck] = useState(null);

  const pick = async (e) => {
    const picked = e.target.files?.[0] || null;
    latest.current = picked;
    onChange(null, Boolean(picked));
    setFile(picked);
    setCheck(null);
    if (!picked) return;
    const problem = validateVideoFile(picked);
    if (problem) {
      setCheck({ error: problem, warnings: [] });
      return;
    }
    const inspected = await inspectVideo(picked);
    if (latest.current !== picked) return; // another file was chosen meanwhile
    const result = checkVideoMeta(inspected.meta);
    setMeta(inspected.meta);
    setCheck(result);
    if (!result.error) onChange({ file: picked, inspected }, false);
  };

  return (
    <div>
      <input ref={input} type="file" accept="video/mp4,video/webm,video/quicktime" onChange={pick} className="hidden" aria-label={label} />
      <button type="button" onClick={() => input.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border px-4 py-5 text-sm font-medium text-foreground hover:bg-secondary">
        <Upload size={18} /> {file ? `${file.name} (${formatBytes(file.size)})` : label}
      </button>
      {file && !check && <p className="mt-2 flex items-center justify-center gap-2 text-xs text-muted-foreground"><Loader2 size={14} className="animate-spin" /> בודק את הסרטון…</p>}
      {check?.error && <p role="alert" className="mt-2 text-sm text-red-600">{check.error}</p>}
      {check && !check.error && (
        <ul className="mt-2 space-y-0.5 text-xs">
          <li className="text-green-700 dark:text-green-300">הסרטון תקין: {Math.round(meta.duration)} שניות, {meta.width}×{meta.height}</li>
          {check.warnings.map((w) => <li key={w} className="text-amber-700 dark:text-amber-300">שימו לב: {w}</li>)}
        </ul>
      )}
    </div>
  );
}
