// Keep the disk snapshot that the user actually edited, even across Vite reloads.
export function readDraft(raw, original) {
  const disk = JSON.parse(original);
  if (!raw) return { base: disk, draft: structuredClone(disk) };
  const saved = JSON.parse(raw);
  const draft = saved.draft ?? saved; // Older drafts stored only the edited values.
  if (JSON.stringify(draft) === original) return { base: disk, draft: structuredClone(disk) };
  return { base: saved.base ?? disk, draft: { ...disk, ...draft } };
}
