import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { examApi } from './examApi';
import { ZoomableImage } from './ZoomableImage';

/** An image of the question (plan, map, chart) with high-DPI lightbox zoom. */
export function ExamImage({ mediaId }: { mediaId: string }) {
  const { t } = useTranslation('exam');
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void examApi.mediaUrl(mediaId).then((u) => live && setUrl(u), () => live && setUrl(null));
    return () => {
      live = false;
    };
  }, [mediaId]);
  if (url === undefined) return null;
  if (url === null) return <p className="text-sm text-muted">{t('image.unavailable')}</p>;
  return <ZoomableImage src={url} alt={t('image.alt')} />;
}
