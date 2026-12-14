import { MAPS } from './content/maps.ts';

// Run before tutorial.ts derives its camera routes. Each preview tab owns its snapshot.
export const previewKey = import.meta.env.DEV && new URLSearchParams(location.search).get('roadPreview');
if (previewKey) {
  const map = MAPS.find(m => m.key === previewKey && m.painted);
  const data = JSON.parse(sessionStorage.getItem('roadPreview'));
  if (!map || data?.key !== previewKey) {
    document.body.textContent = 'Preview expired. Open a new preview from the Road Editor.';
    throw Error('Missing road preview');
  }
  const { lanes, pads, wander, blocked } = data.draft;
  Object.assign(map.painted, { lanes, pads, wander, blocked });
  document.title = 'Road preview · ' + map.name;
}
