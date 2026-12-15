import { useId } from 'react';
import { useSettings, type MotionPreference } from '../settings/settingsContext';

const MOTION_LABELS: Record<MotionPreference, string> = {
  system: 'Motion: system',
  reduce: 'Motion: reduced',
  full: 'Motion: full',
};

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {muted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />}
    </svg>
  );
}

/** The shared master sound setting, stored in this browser. */
export function SoundToggle({ className = 'chip' }: { className?: string }) {
  const { audioEnabled, setAudioEnabled } = useSettings();
  return (
    <button type="button" className={className} aria-pressed={audioEnabled} onClick={() => setAudioEnabled(!audioEnabled)}>
      <SpeakerIcon muted={!audioEnabled} />
      <span>{audioEnabled ? 'Sound on' : 'Sound off'}</span>
    </button>
  );
}

/** Sound (off by default) and motion preference. Stored in this browser only. */
export function SettingsControls({ className = '' }: { className?: string }) {
  const { motionPreference, setMotionPreference } = useSettings();
  const motionId = useId();
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <SoundToggle />
      <label htmlFor={motionId} className="sr-only">
        Animation preference
      </label>
      <select
        id={motionId}
        className="chip cursor-pointer appearance-none bg-transparent pr-3"
        value={motionPreference}
        onChange={(event) => setMotionPreference(event.target.value as MotionPreference)}
      >
        {(Object.keys(MOTION_LABELS) as MotionPreference[]).map((preference) => (
          <option key={preference} value={preference} className="bg-night-900">
            {MOTION_LABELS[preference]}
          </option>
        ))}
      </select>
    </div>
  );
}
