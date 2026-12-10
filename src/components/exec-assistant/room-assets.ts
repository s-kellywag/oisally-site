// "The room is the page", the opening: the painted layers. Each real layer drops
// in by adding its file to src/assets/exec/room/ (see the README there); until
// then the stand-ins passed in are used. Positions and scale live per layer in
// ExecHeroRoom.svelte, in the plate's 1536×1024 space.
import { getImage } from 'astro:assets';

const files = {
  ...import.meta.glob<{ default: ImageMetadata }>('/src/assets/exec/room/*.png', { eager: true }),
  ...import.meta.glob<{ default: ImageMetadata }>('/src/assets/exec/room/*.jpg', { eager: true }),
};
const file = (name: string) => files[`/src/assets/exec/room/${name}`]?.default;

// widths larger than the source are dropped (no upscaling); a bigger source
// file picks them up automatically
async function webp(src: ImageMetadata, want: number[]) {
  const widths = want.filter((w) => w <= src.width);
  if (!widths.length) widths.push(src.width);
  const ims = await Promise.all(widths.map((width) => getImage({ src, width, format: 'webp', quality: 80 })));
  return { src: ims[ims.length - 1].src, srcset: ims.map((im, k) => `${im.src} ${widths[k]}w`).join(', ') };
}

export async function roomScene(standins: { sal: ImageMetadata }) {
  const plate = file('room-plate.png') ?? file('room-plate.jpg');
  if (!plate) throw new Error('src/assets/exec/room/room-plate.(png|jpg) is missing');
  const sal = file('sal-desk.png');
  const plant = file('plant.png');
  const notes = [1, 2, 3, 4, 5].map((n) => file(`note-${n}.png`));
  return {
    plate: await webp(plate, [720, 1080, 1536, 2048, 2880]),
    sal: await webp(sal ?? standins.sal, [320, 520, 720]),
    plant: plant ? { ...(await webp(plant, [400, 800])), x: -40, y: 640, w: 420, h: 420 } : null,
    notes: notes.every(Boolean)
      ? await Promise.all(notes.map(async (n) => {
          // 1x at the note's board size (140), 2x capped by the painted source (~273–286 px)
          const one = await getImage({ src: n!, width: 140, format: 'webp' });
          const two = await getImage({ src: n!, width: Math.min(280, n!.width), format: 'webp' });
          return { src: one.src, srcset: `${one.src} 1x, ${two.src} 2x` };
        }))
      : null,
  };
}
