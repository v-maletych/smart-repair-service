import { Modal, Pressable, Text, View } from 'react-native';
import { useState } from 'react';
import { Button, Field } from './ui';
import { colors } from '@/utils/theme';

/** In-app confirmation (works the same on iOS, Android and web — no native alert dialogs). */
export function ConfirmModal({ visible, title, text, confirmText, variant = 'primary', comment, onCancel, onConfirm, loading }: {
  visible: boolean; title: string; text?: string; confirmText: string; variant?: 'primary' | 'danger' | 'success';
  comment?: 'optional' | 'required'; loading?: boolean; onCancel: () => void; onConfirm: (comment: string) => void;
}) {
  const [value, setValue] = useState('');
  const invalid = comment === 'required' && !value.trim();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onCancel} />
      <View style={{ backgroundColor: '#fff', padding: 20, gap: 14, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
        <Text style={{ fontSize: 20, fontWeight: '700', color: colors.text }}>{title}</Text>
        {text ? <Text style={{ fontSize: 15, color: colors.text }}>{text}</Text> : null}
        {comment ? <Field label={comment === 'required' ? 'Коментар *' : 'Коментар'} value={value} onChangeText={setValue}
          multiline maxLength={1000} placeholder="Напишіть причину" /> : null}
        <Button title={confirmText} variant={variant} disabled={invalid} loading={loading}
          onPress={() => { onConfirm(value.trim()); setValue(''); }} />
        <Button title="Скасувати" variant="outline" onPress={onCancel} />
        <View style={{ height: 12 }} />
      </View>
    </Modal>
  );
}
