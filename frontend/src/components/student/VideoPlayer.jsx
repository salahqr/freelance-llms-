// Lesson video. YouTube / Vimeo links render an embed, other URLs a <video> that saves watch time.
// Lessons without a video show a short "reading lesson" banner.
import { useEffect, useRef } from 'react';
import { BookOpen } from 'lucide-react';
import { formatDuration } from '../../utils/format';

const toEmbed = (url) => {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
};

export default function VideoPlayer({ lesson, onProgress }) {
  const lastSaved = useRef(0);
  useEffect(() => { lastSaved.current = lesson.watched_seconds || 0; }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const url = lesson.video_url || '';
  if (!url) {
    return (
      <div className="video-reading">
        <BookOpen size={22} />
        <div><div className="strong">Reading lesson</div><div className="xs muted">About {formatDuration(lesson.duration_seconds)} · read the notes below, then mark the lesson as complete.</div></div>
      </div>
    );
  }

  const embed = toEmbed(url);
  const track = (e) => {
    const t = Math.floor(e.currentTarget.currentTime);
    if (t - lastSaved.current >= 20 || e.type === 'pause' || e.type === 'ended') { lastSaved.current = t; onProgress?.(t); }
  };

  return (
    <div className="video-player">
      {embed
        ? <iframe src={embed} title={lesson.title} allow="encrypted-media; picture-in-picture" allowFullScreen />
        : <video src={url} controls preload="metadata" onTimeUpdate={track} onPause={track} onEnded={track} />}
    </div>
  );
}
