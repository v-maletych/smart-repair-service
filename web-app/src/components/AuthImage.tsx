import { useEffect, useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import { api } from '../api/client';

/** <img> cannot send the JWT header, so the file is fetched as a blob through the API client. */
export function AuthImage({ url, alt, height = 140, onClick }: { url: string; alt: string; height?: number;
  onClick?: (objectUrl: string) => void }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    api.get(url.replace(/^\/api/, ''), { responseType: 'blob' }).then((r) => {
      if (cancelled) return;
      objectUrl = URL.createObjectURL(r.data);
      setSrc(objectUrl);
    }).catch(() => setSrc(''));
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [url]);
  if (src === null) return <Skeleton variant="rectangular" height={height} width={height} />;
  if (!src) return <Box sx={{ height, width: height, bgcolor: 'grey.200' }} />;
  return (
    <Box component="img" src={src} alt={alt} onClick={() => onClick?.(src)}
      sx={{ height, width: height, objectFit: 'cover', borderRadius: 1, cursor: onClick ? 'zoom-in' : 'default' }} />
  );
}
