import { supabase } from '@/api/base44Client';
import { DISCOVER_VIDEOS } from '@/lib/discoverVideos';
import { VIDEO_EXT, checkVideoMeta, validateVideoFile, validateVideoText } from '@/lib/videoSpec';
import { isDisplayNameRequired } from '@/lib/displayName';

const BUCKET = 'discover-videos';
const COLUMNS = 'id, place_id, owner_id, title, description, video_url, poster_url, storage_path, poster_path, duration_seconds, status, review_note, sort_order, created_at, places(id, name)';

// The feed also shows the place's details and the number of comments.
const FEED_COLUMNS = 'id, place_id, owner_id, title, description, video_url, poster_url, sort_order, created_at, places(id, name, city, short_description, lat, lng, tags)';
const COMMENT_COLUMNS = 'id, video_id, user_id, body, author_name, is_owner, created_at';

/** Feed order: admin order first, then newest. */
export const byFeedOrder = (a, b) => a.sort_order - b.sort_order || new Date(b.created_at) - new Date(a.created_at);

/** Approved videos for the public feed. Falls back to the built-in list if the table is not reachable. */
export async function loadFeed() {
  const approved = (columns) => supabase.from('discover_videos').select(columns).eq('status', 'approved');
  let { data, error } = await approved(`${FEED_COLUMNS}, discover_video_comments(count)`);
  // the comments table may not exist yet in this environment: load the feed without counts
  if (error) ({ data, error } = await approved(FEED_COLUMNS));
  if (error) return DISCOVER_VIDEOS.map((v) => ({ id: v.id, title: v.title, description: v.description, video_url: v.src, poster_url: v.poster }));
  return [...data].sort(byFeedOrder);
}

/** Comments of one video, oldest first. */
export async function loadComments(videoId) {
  const { data, error } = await supabase
    .from('discover_video_comments')
    .select(COMMENT_COLUMNS)
    .eq('video_id', videoId)
    .order('created_at');
  if (error) throw new Error('לא הצלחנו לטעון את התגובות');
  return data || [];
}

/** Adds a comment as the signed-in user and returns the saved row (with the name the server chose). */
export async function addComment(videoId, body) {
  const { data: { session } } = await supabase.auth.getSession();
  const uid = session?.user?.id;
  if (!uid) throw new Error('צריך להתחבר כדי להגיב');
  const { data, error } = await supabase
    .from('discover_video_comments')
    .insert({ video_id: videoId, user_id: uid, body: body.trim() })
    .select(COMMENT_COLUMNS)
    .single();
  if (error) {
    if (isDisplayNameRequired(error)) throw Object.assign(new Error('צריך לבחור שם לפני שמגיבים'), { code: 'display_name_required' });
    const limited = error.hint === 'too_many_requests' || /rate limit/i.test(error.message || '');
    throw new Error(limited ? 'יותר מדי תגובות בזמן קצר. נסו שוב בעוד כמה דקות' : 'שליחת התגובה נכשלה');
  }
  return data;
}

export async function deleteComment(commentId) {
  const { error } = await supabase.from('discover_video_comments').delete().eq('id', commentId);
  if (error) throw new Error('מחיקת התגובה נכשלה');
}

/** Everything (admin) or the caller's own videos (RLS decides). */
export async function loadAll() {
  const { data, error } = await supabase.from('discover_videos').select(COLUMNS).order('sort_order').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/** Removes the storage files of a video (no-op for built-in ones), then the row. */
export async function deleteVideo(video) {
  const { error } = await supabase.from('discover_videos').delete().eq('id', video.id);
  if (error) throw error;
  await removeFiles([video.storage_path, video.poster_path]);
}

/** Reads duration / size from the file and grabs a poster frame (JPEG blob). */
export function inspectVideo(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    const done = (result) => {
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const fail = () => done({ meta: { duration: NaN, width: 0, height: 0 }, poster: null });
    video.onerror = fail;
    video.onloadedmetadata = () => {
      const meta = { duration: video.duration, width: video.videoWidth, height: video.videoHeight };
      video.onseeked = () => {
        try {
          const scale = Math.min(1, 540 / meta.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(meta.width * scale);
          canvas.height = Math.round(meta.height * scale);
          canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => done({ meta, poster: blob }), 'image/jpeg', 0.8);
        } catch {
          done({ meta, poster: null });
        }
      };
      video.currentTime = Math.min(1, (video.duration || 2) / 2);
    };
    video.src = url;
  });
}

/** Turns any image the browser can open into a JPEG cover (the bucket accepts only JPEG images). */
export async function imageToJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const scale = Math.min(1, 1080 / img.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('empty image');
    return blob;
  } catch {
    throw new Error('לא הצלחנו לקרוא את התמונה. נסה קובץ JPG או PNG');
  } finally {
    URL.revokeObjectURL(url);
  }
}

const publicUrl = (path) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
const newBase = (folder) => `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

function assertValid({ upload, title, description }) {
  if (upload) {
    const fileProblem = validateVideoFile(upload.file);
    if (fileProblem) throw new Error(fileProblem);
    const metaCheck = checkVideoMeta(upload.inspected.meta);
    if (metaCheck.error) throw new Error(metaCheck.error);
  }
  const textErrors = validateVideoText({ title, description });
  if (Object.keys(textErrors).length > 0) throw new Error(Object.values(textErrors)[0]);
}

/** Uploads a video and its poster; returns the matching table fields. */
async function uploadVideoFiles(folder, { file, inspected }, poster = inspected.poster) {
  const base = newBase(folder);
  const videoPath = `${base}.${VIDEO_EXT[file.type]}`;
  const { error: upErr } = await supabase.storage.from(BUCKET).upload(videoPath, file, { contentType: file.type });
  if (upErr) throw new Error('ההעלאה נכשלה. בדוק את החיבור ונסה שוב');

  let posterPath = null;
  if (poster) {
    posterPath = `${base}.jpg`;
    const { error: posterErr } = await supabase.storage.from(BUCKET).upload(posterPath, poster, { contentType: 'image/jpeg' });
    if (posterErr) posterPath = null; // the video still works without a poster
  }
  return {
    video_url: publicUrl(videoPath),
    poster_url: posterPath ? publicUrl(posterPath) : null,
    storage_path: videoPath,
    poster_path: posterPath,
    duration_seconds: Math.round(inspected.meta.duration * 10) / 10,
  };
}

const removeFiles = async (paths) => {
  const existing = paths.filter(Boolean);
  if (existing.length > 0) await supabase.storage.from(BUCKET).remove(existing); // best effort
};

/**
 * Admin: creates a site video (no `video`) or updates an existing one, and returns the saved row.
 * `upload` ({ file, inspected }) replaces the video file, `poster` (JPEG blob) replaces only the cover.
 * Replaced files are deleted only after the row points at the new ones.
 */
export async function saveAdminVideo({ video, title, description, placeId, upload, poster, status, sortOrder }) {
  assertValid({ upload, title, description });
  if (!video && !upload) throw new Error('לא נבחר קובץ');

  let files = {};
  if (upload) {
    files = await uploadVideoFiles('site', upload, poster || upload.inspected.poster);
  } else if (poster) {
    const path = `${newBase('site')}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, poster, { contentType: 'image/jpeg' });
    if (error) throw new Error('העלאת תמונת השער נכשלה. נסה שוב');
    files = { poster_url: publicUrl(path), poster_path: path };
  }

  const fields = { title: title.trim(), description: description.trim() || null, place_id: placeId, ...files };
  const table = supabase.from('discover_videos');
  const query = video ? table.update(fields).eq('id', video.id) : table.insert({ ...fields, status, sort_order: sortOrder });
  const { data, error } = await query.select(COLUMNS).single();
  if (error) {
    await removeFiles([files.storage_path, files.poster_path]);
    throw new Error('שמירת הסרטון נכשלה');
  }
  if (video) await removeFiles([files.storage_path && video.storage_path, 'poster_path' in files && video.poster_path]);
  return data;
}

/** Full owner flow: validate, upload video + poster, create a pending row. Throws a Hebrew message on failure. */
export async function submitOwnerVideo({ file, placeId, title, description, inspected }) {
  assertValid({ upload: { file, inspected }, title, description });

  const { data: { session } } = await supabase.auth.getSession();
  const uid = session?.user?.id;
  if (!uid) throw new Error('צריך להתחבר כדי להעלות סרטון');

  const files = await uploadVideoFiles(`owners/${uid}`, { file, inspected });
  const { error } = await supabase.from('discover_videos').insert({
    place_id: placeId,
    owner_id: uid,
    title: title.trim(),
    description: description.trim() || null,
    ...files,
  });
  if (error) {
    await removeFiles([files.storage_path, files.poster_path]);
    throw new Error(error.message?.includes('too many') ? 'לעסק כבר יש 3 סרטונים. מחק אחד כדי להעלות חדש' : 'שמירת הסרטון נכשלה');
  }
}
