// Everything about where things stand. All numbers are percentages of the 16:9 stage.
export type SuspectPlace = {
  slug: string; // folder under /images/suspects
  x: number; // centre of the figure
  bottom: number; // gap under the figure
  height: number;
  aspect: number; // width / height of room.png
  depth: number; // higher is nearer the viewer
  head: { x: number; y: number }; // what the camera zooms in on
  idle: 'breathe' | 'sway';
  hit: string; // clip-path of the clickable area, so transparent corners do not block neighbours
};

// Keyed by character id in the case file.
export const SUSPECTS: Record<string, SuspectPlace> = {
  c5: { slug: 'nora-lisle', x: 15, bottom: 15, height: 58, aspect: 9 / 16, depth: 1, head: { x: 14, y: 33 }, idle: 'breathe', hit: 'inset(5% 25% 3% 26%)' },
  c1: { slug: 'rupert-ashby', x: 40, bottom: 15, height: 60, aspect: 9 / 16, depth: 2, head: { x: 40, y: 31 }, idle: 'sway', hit: 'inset(5% 20% 3% 22%)' },
  c2: { slug: 'edmund-ashby', x: 55, bottom: 9, height: 51, aspect: 3 / 4, depth: 3, head: { x: 55, y: 49 }, idle: 'breathe', hit: 'inset(9% 8% 3% 11%)' },
  c4: { slug: 'harriet-pell', x: 68, bottom: 19, height: 44, aspect: 3 / 4, depth: 1, head: { x: 68, y: 43 }, idle: 'breathe', hit: 'inset(6% 9% 4% 13%)' },
  c3: { slug: 'vivien-marsh', x: 82, bottom: 2, height: 47, aspect: 4 / 3, depth: 4, head: { x: 88, y: 59 }, idle: 'sway', hit: 'polygon(6% 50%, 50% 30%, 62% 6%, 84% 6%, 97% 45%, 92% 97%, 6% 97%)' },
};

export const ZOOM = { scale: 2.3, to: { x: 27, y: 42 } };

// Click for a line of flavour. Positions match scenes/room.png.
export const FLAVOUR = [
  { name: 'El caballete cubierto', x: 28, y: 48, line: 'Una sábana sobre un lienzo. Nadie en la sala lo ha mirado de frente.' },
  { name: 'La marina', x: 50, y: 31, line: 'Un mar frío y gris, pintado con prisa. Saltmere, quizá, antes de que alguien tuviera motivos para recordarlo.' },
  { name: 'La licorera', x: 84, y: 59, line: 'Whisky, dos dedos menos que cuando llegaron los invitados.' },
];
