import * as ImagePicker from 'expo-image-picker';
import { Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/utils/theme';

export type LocalPhoto = { uri: string; name: string; type: string };

const toPhoto = (a: ImagePicker.ImagePickerAsset, i: number): LocalPhoto => ({
  uri: a.uri,
  name: a.fileName ?? `photo_${Date.now()}_${i}.jpg`,
  type: a.mimeType ?? 'image/jpeg',
});

/** Camera or gallery; images are compressed (quality 0.6) before upload. */
export async function pickPhotos(source: 'camera' | 'library', limit: number): Promise<LocalPhoto[] | string> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return 'Немає доступу до камери. Дозвольте його в налаштуваннях телефону.';
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
    return r.canceled ? [] : r.assets.map(toPhoto);
  }
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return 'Немає доступу до фото. Дозвольте його в налаштуваннях телефону.';
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6,
    allowsMultipleSelection: true, selectionLimit: limit });
  return r.canceled ? [] : r.assets.slice(0, limit).map(toPhoto);
}

export function PhotoStrip({ photos, onRemove }: { photos: LocalPhoto[]; onRemove?: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {photos.map((p, i) => (
        <View key={p.uri}>
          <Image source={{ uri: p.uri }} style={{ width: 80, height: 80, borderRadius: 10 }} />
          {onRemove && (
            <Pressable onPress={() => onRemove(i)} hitSlop={10}
              style={{ position: 'absolute', top: -6, right: -6, backgroundColor: colors.danger, borderRadius: 12 }}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          )}
        </View>
      ))}
      {photos.length === 0 && <Text style={{ color: colors.muted }}>Фото не додано</Text>}
    </View>
  );
}
