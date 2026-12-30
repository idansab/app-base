import { beforeEach, describe, expect, it, vi } from 'vitest';

const calls = vi.hoisted(() => ({ list: [], failRow: false }));

vi.mock('@/api/base44Client', () => {
  const row = (action, fields) => {
    const query = { eq: () => query, select: () => query, single: async () => (calls.failRow ? { data: null, error: { message: 'no' } } : { data: { id: 'v1', ...fields }, error: null }) };
    calls.list.push([action, fields]);
    return query;
  };
  return {
    supabase: {
      from: () => ({ insert: (fields) => row('insert', fields), update: (fields) => row('update', fields) }),
      storage: {
        from: () => ({
          upload: async (path) => {
            calls.list.push(['upload', path]);
            return { error: null };
          },
          remove: async (paths) => {
            calls.list.push(['remove', paths]);
            return { error: null };
          },
          getPublicUrl: (path) => ({ data: { publicUrl: `https://files/${path}` } }),
        }),
      },
    },
  };
});

const { saveAdminVideo } = await import('./discoverApi');

const upload = { file: { type: 'video/mp4', size: 1000 }, inspected: { meta: { duration: 12.34, width: 1080, height: 1920 }, poster: 'frame' } };
const text = { title: ' כותרת טובה ', description: '', placeId: null };
const existing = { id: 'v1', storage_path: 'site/old.mp4', poster_path: 'site/old.jpg' };
const actions = () => calls.list.map(([name]) => name);

beforeEach(() => {
  calls.list = [];
  calls.failRow = false;
});

describe('saveAdminVideo', () => {
  it('uploads a new video with its cover into the site folder', async () => {
    const saved = await saveAdminVideo({ ...text, upload, status: 'approved', sortOrder: 0 });
    expect(actions()).toEqual(['upload', 'upload', 'insert']);
    expect(saved).toMatchObject({ title: 'כותרת טובה', description: null, status: 'approved', sort_order: 0, duration_seconds: 12.3 });
    expect(saved.storage_path).toMatch(/^site\/.+\.mp4$/);
    expect(saved.poster_path).toMatch(/^site\/.+\.jpg$/);
  });

  it('changes only the texts when no file was chosen', async () => {
    await saveAdminVideo({ ...text, video: existing });
    expect(calls.list).toEqual([['update', { title: 'כותרת טובה', description: null, place_id: null }]]);
  });

  it('removes the replaced files only after the row was saved', async () => {
    await saveAdminVideo({ ...text, video: existing, upload });
    expect(actions()).toEqual(['upload', 'upload', 'update', 'remove']);
    expect(calls.list.at(-1)[1]).toEqual(['site/old.mp4', 'site/old.jpg']);
  });

  it('keeps the video file when only the cover is replaced', async () => {
    await saveAdminVideo({ ...text, video: existing, poster: 'image' });
    expect(calls.list.at(-1)).toEqual(['remove', ['site/old.jpg']]);
  });

  it('cleans up the new files and keeps the old ones when saving fails', async () => {
    calls.failRow = true;
    await expect(saveAdminVideo({ ...text, video: existing, upload })).rejects.toThrow('שמירת הסרטון נכשלה');
    const removed = calls.list.at(-1)[1];
    expect(removed).toHaveLength(2);
    expect(removed).not.toContain('site/old.mp4');
  });

  it('refuses a new video without a file, and a landscape one', async () => {
    await expect(saveAdminVideo(text)).rejects.toThrow('לא נבחר קובץ');
    const wide = { ...upload, inspected: { meta: { duration: 12, width: 1920, height: 1080 } } };
    await expect(saveAdminVideo({ ...text, upload: wide })).rejects.toThrow('לאורך');
    expect(calls.list).toEqual([]);
  });
});
