import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, TextField } from '@mui/material';
import { useState } from 'react';

interface Props {
  open: boolean; title: string; text?: string; confirmText?: string; withComment?: boolean;
  commentRequired?: boolean; onClose: () => void; onConfirm: (comment: string) => void; busy?: boolean;
}

export function ConfirmDialog({ open, title, text, confirmText = 'Підтвердити', withComment, commentRequired,
  onClose, onConfirm, busy }: Props) {
  const [comment, setComment] = useState('');
  const invalid = commentRequired && !comment.trim();
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {text && <DialogContentText sx={{ mb: 2 }}>{text}</DialogContentText>}
        {withComment && (
          <TextField autoFocus fullWidth multiline minRows={2} label={commentRequired ? 'Коментар *' : 'Коментар'}
            value={comment} onChange={(e) => setComment(e.target.value)} inputProps={{ maxLength: 1000 }} />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Скасувати</Button>
        <Button variant="contained" disabled={invalid || busy} onClick={() => { onConfirm(comment.trim()); setComment(''); }}>
          {confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
