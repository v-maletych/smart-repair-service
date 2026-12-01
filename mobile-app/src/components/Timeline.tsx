import { Text, View } from 'react-native';
import type { StatusHistory } from '@/api/types';
import { colors, dateTime, STATUS_COLOR } from '@/utils/theme';

export function Timeline({ items }: { items: StatusHistory[] }) {
  return (
    <View>
      {items.map((h, i) => (
        <View key={h.id} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, marginTop: 4, backgroundColor: STATUS_COLOR[h.toStatus] }} />
            {i < items.length - 1 && <View style={{ width: 2, flex: 1, backgroundColor: colors.border, minHeight: 20 }} />}
          </View>
          <View style={{ paddingBottom: 14, flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.text }}>{h.toStatusLabel}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{dateTime(h.changedAt)} · {h.changedByName}</Text>
            {h.comment ? <Text style={{ color: colors.muted }}>«{h.comment}»</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}
