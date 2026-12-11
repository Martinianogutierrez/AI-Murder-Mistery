'use client';
import Image from 'next/image';
import { useState } from 'react';
import { SUSPECTS } from '../../config/scene.config';

// Full-bleed scene picture. If the file is missing, the painted CSS backdrop behind it shows.
export function Scene({ name, blurred = false }: { name: 'title' | 'room'; blurred?: boolean }) {
  const [missing, setMissing] = useState(false);
  return (
    <div className={`scene scene-${name} ${blurred ? 'blurred' : ''}`} aria-hidden>
      {!missing && (
        <Image src={`/images/scenes/${name}.png`} alt="" fill preload sizes="100vw" onError={() => setMissing(true)} />
      )}
    </div>
  );
}

// `kind` is the file name, so thinking.png and answering.png can be added later.
export function SuspectArt({ id, kind }: { id: string; kind: 'neutral' | 'room' }) {
  const [missing, setMissing] = useState(false);
  if (missing) {
    return (
      <svg className="silhouette" viewBox="0 0 100 130" preserveAspectRatio="xMidYMax meet" aria-hidden>
        <path d="M50 12c13 0 19 10 18 23-1 9-5 16-9 20v8c18 5 31 14 34 67H7c3-53 16-62 34-67v-8c-4-4-8-11-9-20-1-13 5-23 18-23z" />
      </svg>
    );
  }
  return (
    <Image
      className="suspect-art"
      src={`/images/suspects/${SUSPECTS[id].slug}/${kind}.png`}
      alt=""
      fill
      loading="eager"
      sizes={kind === 'room' ? '40vw' : '50vw'}
      onError={() => setMissing(true)}
    />
  );
}
