import { useState } from 'react';
import { Button, Dialog, cn } from '../../design';
import { normalizeMediaUrl } from '../../design/mediaUrl';

export interface ZoomableImageProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
}

/**
 * High-DPI Exam & Study Illustration / Graphic Viewer with 1-Click Lightbox Zoom.
 * Essential for TOEIC Part 1 Photographs, Part 3/4 Charts & Schedules, and IELTS Maps/Diagrams on Mobile & iPad.
 */
export function ZoomableImage({ src: rawSrc, alt, caption, className }: ZoomableImageProps) {
  const src = normalizeMediaUrl(rawSrc);
  const [open, setOpen] = useState(false);

  return (
    <figure className="flex flex-col gap-1.5 font-sans" data-testid="zoomable-image">
      <div className="group relative inline-flex w-fit max-w-full flex-col overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-xs">
        <img
          src={src}
          alt={alt}
          onClick={() => setOpen(true)}
          className={cn('max-h-80 w-auto max-w-full cursor-zoom-in rounded-xl object-contain', className)}
        />
        <div className="mt-1.5 flex items-center justify-between gap-2 px-1">
          {caption ? (
            <figcaption className="text-xs font-medium text-muted">{caption}</figcaption>
          ) : (
            <span className="text-[11px] font-medium text-muted">Nhấn vào ảnh để phóng to rõ nét</span>
          )}
          <button
            type="button"
            data-testid="btn-zoom-image"
            onClick={() => setOpen(true)}
            className="shrink-0 cursor-pointer rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-bold text-primary transition-colors hover:border-primary/40 hover:bg-sunken"
          >
            🔍 Phóng to
          </button>
        </div>
      </div>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={alt || 'Xem chi tiết hình ảnh & biểu đồ'}
        description={caption ?? 'Hình minh hoạ độ phân giải cao (Retina 2x)'}
        footer={
          <Button variant="primary" onClick={() => setOpen(false)}>
            Đóng cửa sổ ảnh
          </Button>
        }
      >
        <div data-testid="image-zoom-dialog" className="flex justify-center overflow-auto rounded-xl border border-line bg-paper p-2">
          <img src={src} alt={alt} className="max-h-[76vh] w-auto max-w-full rounded-lg object-contain" />
        </div>
      </Dialog>
    </figure>
  );
}
