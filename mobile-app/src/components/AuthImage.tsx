import { useEffect, useState } from 'react';
import { Image, Platform, View, type ImageStyle } from 'react-native';
import { API_URL } from '@/api/client';
import { tokenStore } from '@/api/tokenStore';

/** Attachments require the JWT: native Image sends headers; on web we fetch a blob. */
export function AuthImage({ url, style }: { url: string; style: ImageStyle }) {
  const full = API_URL.replace(/\/api$/, '') + url;
  const [webSrc, setWebSrc] = useState<string | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let objectUrl: string | null = null;
    fetch(full, { headers: { Authorization: `Bearer ${tokenStore.get()}` } })
      .then((r) => r.blob()).then((b) => { objectUrl = URL.createObjectURL(b); setWebSrc(objectUrl); }).catch(() => {});
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [full]);
  if (Platform.OS === 'web') {
    return webSrc ? <Image source={{ uri: webSrc }} style={style} /> : <View style={[style, { backgroundColor: '#e3e7ee' }]} />;
  }
  return <Image source={{ uri: full, headers: { Authorization: `Bearer ${tokenStore.get()}` } }} style={style} />;
}
