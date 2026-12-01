import { Alert, Autocomplete, Box, Button, Card, CardContent, CardHeader, Checkbox, Chip, Dialog, Divider,
  FormControl, Grid2 as Grid, IconButton, InputLabel, MenuItem, Select, Snackbar, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import CheckIcon from '@mui/icons-material/Check';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import QrCodeIcon from '@mui/icons-material/QrCode2';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { estimateApi, partApi, requestApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import type { Estimate, FaultCategory, Part, RequestAction, RequestDetail } from '../api/types';
import { StatusChip } from '../components/StatusChip';
import { StatusTimeline } from '../components/StatusTimeline';
import { AuthImage } from '../components/AuthImage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { DEVICE_TYPE_LABEL, ESTIMATE_STATUS_LABEL, FAULT_LABEL, dateTime, money } from '../utils/labels';

type Toast = { severity: 'success' | 'error'; text: string } | null;

/** Transition buttons; visibility comes from backend `allowedActions` (backend still validates every call). */
const TRANSITIONS: { action: RequestAction; path: string; label: string; color?: 'error' | 'success' | 'primary';
  confirm: string; comment?: 'optional' | 'required' }[] = [
  { action: 'ACCEPT', path: 'accept', label: 'Прийняти в роботу', confirm: 'Прийняти заявку? Ви станете виконавцем.' },
  { action: 'START_DIAGNOSTICS', path: 'start-diagnostics', label: 'Почати діагностику', confirm: 'Почати діагностику?' },
  { action: 'START_REPAIR', path: 'start-repair', label: 'Почати ремонт', confirm: 'Клієнт погодив кошторис. Почати ремонт?' },
  { action: 'READY', path: 'ready', label: 'Готово до видачі', color: 'success', confirm: 'Усі роботи виконано? Клієнт отримає сповіщення.' },
  { action: 'COMPLETE', path: 'complete', label: 'Видати пристрій', color: 'success', confirm: 'Пристрій видано клієнту? Запчастини буде списано зі складу.' },
  { action: 'CLOSE_UNREPAIRED', path: 'close-unrepaired', label: 'Закрити без ремонту', color: 'error', confirm: 'Закрити заявку без ремонту?', comment: 'required' },
  { action: 'CANCEL', path: 'cancel', label: 'Скасувати заявку', color: 'error', confirm: 'Скасувати заявку?', comment: 'optional' },
];

export function RequestDetailPage() {
  const id = Number(useParams().id);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [toast, setToast] = useState<Toast>(null);
  const [dialog, setDialog] = useState<(typeof TRANSITIONS)[number] | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['request', id], queryFn: () => requestApi.get(id), refetchInterval: 15000 });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['request', id] });
    qc.invalidateQueries({ queryKey: ['requests'] });
    qc.invalidateQueries({ queryKey: ['unread'] });
  };
  const ok = (text: string) => { setToast({ severity: 'success', text }); refresh(); };
  const fail = (e: unknown) => { setToast({ severity: 'error', text: errorMessage(e) }); refresh(); };

  const transition = useMutation({
    mutationFn: ({ path, comment }: { path: string; comment?: string }) =>
      requestApi.action(id, path, comment !== undefined ? { comment } : undefined),
    onSuccess: (r) => { setDialog(null); ok(`Статус: ${r.statusLabel}`); },
    onError: (e) => { setDialog(null); fail(e); },
  });

  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorAlert error={q.error} onRetry={q.refetch} />;
  const r = q.data;
  const can = (a: RequestAction) => r.allowedActions.includes(a);

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
        <IconButton onClick={() => navigate(-1)}><ArrowBackIcon /></IconButton>
        <Typography variant="h5" fontWeight={700}>{r.number}</Typography>
        <StatusChip status={r.status} size="medium" />
        <Box sx={{ flex: 1 }} />
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {TRANSITIONS.filter((t) => can(t.action)).map((t) => (
            <Button key={t.action} variant={t.color === 'error' ? 'outlined' : 'contained'} color={t.color ?? 'primary'}
              onClick={() => setDialog(t)}>{t.label}</Button>
          ))}
        </Stack>
      </Stack>

      {r.status === 'AWAITING_APPROVAL' && r.technicianId && !can('APPROVE') && (
        <Alert severity="warning">Кошторис надіслано клієнту. Ремонт можна почати лише після погодження.</Alert>
      )}
      {r.status === 'REJECTED' && (
        <Alert severity="error">Клієнт відхилив кошторис. Підготуйте нову версію або закрийте заявку без ремонту.</Alert>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={2}>
            <InfoCard r={r} />
            <PhotosCard r={r} canUpload={can('UPLOAD_PHOTO')} onPreview={setPreview} ok={ok} fail={fail} />
            <DiagnosticCard r={r} editable={can('EDIT_DIAGNOSTIC')} ok={ok} fail={fail} />
            <OperationsCard r={r} editable={can('EDIT_OPERATIONS')} canMarkDone={can('MARK_OPERATION_DONE')} ok={ok} fail={fail} />
            {can('CREATE_ESTIMATE') && <EstimateBuilder r={r} ok={ok} fail={fail} />}
            <EstimatesCard r={r} canSend={can('SEND_ESTIMATE')} canDecide={can('APPROVE')} ok={ok} fail={fail} />
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardHeader title="Історія статусів" />
            <CardContent><StatusTimeline items={r.history} /></CardContent>
          </Card>
        </Grid>
      </Grid>

      {dialog && (
        <ConfirmDialog open title={dialog.label} text={dialog.confirm} withComment={!!dialog.comment}
          commentRequired={dialog.comment === 'required'} busy={transition.isPending}
          onClose={() => setDialog(null)}
          onConfirm={(comment) => transition.mutate({ path: dialog.path, comment: dialog.comment ? comment : undefined })} />
      )}
      <Dialog open={!!preview} onClose={() => setPreview(null)} maxWidth="lg">
        {preview && <Box component="img" src={preview} sx={{ maxWidth: '90vw', maxHeight: '90vh' }} />}
      </Dialog>
      <Snackbar open={!!toast} autoHideDuration={5000} onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {toast ? <Alert severity={toast.severity} variant="filled" onClose={() => setToast(null)}>{toast.text}</Alert> : undefined}
      </Snackbar>
    </Stack>
  );
}

type CardProps = { r: RequestDetail; ok: (t: string) => void; fail: (e: unknown) => void };

function InfoCard({ r }: { r: RequestDetail }) {
  const row = (label: string, value?: React.ReactNode) => (
    <Grid size={{ xs: 12, sm: 6 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography>{value ?? '—'}</Typography>
    </Grid>
  );
  return (
    <Card>
      <CardHeader title="Заявка" subheader={`Створено ${dateTime(r.createdAt)}`} />
      <CardContent>
        <Typography sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>{r.problemDescription}</Typography>
        <Grid container spacing={2}>
          {row('Пристрій', <>
            {r.device.brand} {r.device.model} ({DEVICE_TYPE_LABEL[r.device.deviceType]})
            <Tooltip title="QR-етикетка та історія пристрою">
              <IconButton size="small" component={RouterLink} to={`/devices/${r.device.id}`}><QrCodeIcon fontSize="small" /></IconButton>
            </Tooltip>
          </>)}
          {row('Серійний номер', r.device.serialNumber)}
          {row('Клієнт', r.clientName)}
          {row('Контакти', [r.clientPhone, r.clientEmail].filter(Boolean).join(' · '))}
          {row('Майстер', r.technicianName)}
          {row('Завершено', r.completedAt ? dateTime(r.completedAt) : undefined)}
        </Grid>
      </CardContent>
    </Card>
  );
}

function PhotosCard({ r, canUpload, onPreview, ok, fail }: CardProps & { canUpload: boolean; onPreview: (u: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useMutation({
    mutationFn: (files: File[]) => Promise.all(files.map((f) => requestApi.upload(r.id, f))),
    onSuccess: (a) => ok(`Завантажено файлів: ${a.length}`),
    onError: fail,
  });
  const images = r.attachments.filter((a) => a.contentType.startsWith('image/'));
  const others = r.attachments.filter((a) => !a.contentType.startsWith('image/'));
  return (
    <Card>
      <CardHeader title={`Фото та файли (${r.attachments.length})`} action={canUpload && (
        <>
          <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,application/pdf"
            onChange={(e) => { const f = Array.from(e.target.files ?? []); if (f.length) upload.mutate(f); e.target.value = ''; }} />
          <Button startIcon={<PhotoCameraIcon />} disabled={upload.isPending} onClick={() => input.current?.click()}>Додати</Button>
        </>
      )} />
      <CardContent>
        {r.attachments.length === 0 && <Typography color="text.secondary">Файлів немає</Typography>}
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {images.map((a) => (
            <Box key={a.id}>
              <AuthImage url={a.url} alt={a.originalName} onClick={onPreview} />
              <Typography variant="caption" display="block" color="text.secondary">
                {a.diagnosticId ? 'Діагностика' : a.uploadedByName}
              </Typography>
            </Box>
          ))}
        </Stack>
        {others.map((a) => <Chip key={a.id} label={a.originalName} sx={{ mt: 1, mr: 1 }} />)}
      </CardContent>
    </Card>
  );
}

function DiagnosticCard({ r, editable, ok, fail }: CardProps & { editable: boolean }) {
  const d = r.diagnostic;
  const [cat, setCat] = useState<FaultCategory | ''>(d?.faultCategory ?? '');
  const [findings, setFindings] = useState(d?.findings ?? '');
  const [rec, setRec] = useState(d?.recommendations ?? '');
  useEffect(() => { setCat(d?.faultCategory ?? ''); setFindings(d?.findings ?? ''); setRec(d?.recommendations ?? ''); }, [d?.id, d?.updatedAt]);
  const save = useMutation({
    mutationFn: () => requestApi.saveDiagnostic(r.id, { faultCategory: cat as FaultCategory, findings, recommendations: rec || undefined }),
    onSuccess: () => ok('Діагностику збережено'),
    onError: fail,
  });
  if (!editable && !d) return null;
  return (
    <Card>
      <CardHeader title="Діагностика" subheader={d ? `${d.technicianName} · ${dateTime(d.updatedAt)}` : 'Ще не заповнено'} />
      <CardContent>
        {editable ? (
          <Stack spacing={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Категорія несправності *</InputLabel>
              <Select label="Категорія несправності *" value={cat} onChange={(e) => setCat(e.target.value as FaultCategory)}>
                {Object.entries(FAULT_LABEL).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField label="Висновок *" multiline minRows={2} value={findings} onChange={(e) => setFindings(e.target.value)}
              error={findings.length > 0 && findings.trim().length < 5} helperText="Мінімум 5 символів" />
            <TextField label="Рекомендації" multiline minRows={2} value={rec} onChange={(e) => setRec(e.target.value)} />
            <Box><Button variant="contained" disabled={!cat || findings.trim().length < 5 || save.isPending}
              onClick={() => save.mutate()}>Зберегти діагностику</Button></Box>
          </Stack>
        ) : d && (
          <Stack spacing={1}>
            <Box><Chip label={FAULT_LABEL[d.faultCategory]} color="secondary" /></Box>
            <Typography sx={{ whiteSpace: 'pre-wrap' }}>{d.findings}</Typography>
            {d.recommendations && <Typography color="text.secondary">Рекомендації: {d.recommendations}</Typography>}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

function OperationsCard({ r, editable, canMarkDone, ok, fail }: CardProps & { editable: boolean; canMarkDone: boolean }) {
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [minutes, setMinutes] = useState('60');
  const add = useMutation({
    mutationFn: () => requestApi.addOperation(r.id, { name, laborCost: Number(cost), durationMinutes: Number(minutes) }),
    onSuccess: () => { setName(''); setCost(''); ok('Операцію додано'); },
    onError: fail,
  });
  const del = useMutation({ mutationFn: (opId: number) => requestApi.deleteOperation(r.id, opId), onSuccess: () => ok('Операцію видалено'), onError: fail });
  const done = useMutation({ mutationFn: (opId: number) => requestApi.operationDone(r.id, opId), onSuccess: () => ok('Операцію виконано'), onError: fail });
  if (!editable && r.operations.length === 0) return null;
  const approved = r.estimates.find((e) => e.status === 'APPROVED');
  const approvedOps = new Set(approved?.items.map((i) => i.operationId).filter(Boolean));
  return (
    <Card>
      <CardHeader title="Операції ремонту" />
      <CardContent>
        <Table size="small">
          <TableHead><TableRow>
            <TableCell>Операція</TableCell><TableCell align="right">Вартість</TableCell>
            <TableCell align="right">Тривалість</TableCell><TableCell>Стан</TableCell><TableCell />
          </TableRow></TableHead>
          <TableBody>
            {r.operations.map((o) => (
              <TableRow key={o.id}>
                <TableCell>{o.name}</TableCell>
                <TableCell align="right">{money(o.laborCost)}</TableCell>
                <TableCell align="right">{o.durationMinutes} хв</TableCell>
                <TableCell>{o.status === 'DONE' ? <Chip size="small" color="success" label="Виконано" /> :
                  approved && !approvedOps.has(o.id) ? <Chip size="small" label="Не погоджено" /> : <Chip size="small" label="Заплановано" />}</TableCell>
                <TableCell align="right">
                  {editable && <IconButton size="small" onClick={() => del.mutate(o.id)}><DeleteIcon fontSize="small" /></IconButton>}
                  {canMarkDone && o.status !== 'DONE' && approvedOps.has(o.id) && (
                    <Button size="small" startIcon={<CheckIcon />} onClick={() => done.mutate(o.id)}>Виконано</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {editable && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2 }}>
            <TextField size="small" label="Назва операції" value={name} onChange={(e) => setName(e.target.value)} sx={{ flex: 2 }} />
            <TextField size="small" label="Вартість, ₴" type="number" value={cost} onChange={(e) => setCost(e.target.value)} sx={{ flex: 1 }} inputProps={{ min: 0 }} />
            <TextField size="small" label="Хвилин" type="number" value={minutes} onChange={(e) => setMinutes(e.target.value)} sx={{ width: 100 }} inputProps={{ min: 1 }} />
            <Button variant="outlined" disabled={!name.trim() || cost === '' || Number(cost) < 0 || Number(minutes) < 1 || add.isPending}
              onClick={() => add.mutate()}>Додати</Button>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

function EstimateBuilder({ r, ok, fail }: CardProps) {
  const [days, setDays] = useState('2');
  const [opIds, setOpIds] = useState<number[]>(r.operations.map((o) => o.id));
  const [lines, setLines] = useState<{ part: Part; quantity: number }[]>([]);
  const [search, setSearch] = useState('');
  useEffect(() => { setOpIds(r.operations.map((o) => o.id)); }, [r.operations.length]);
  const parts = useQuery({ queryKey: ['parts', 'active', search], queryFn: () => partApi.search({ search, active: true, size: 20 }) });
  const create = useMutation({
    mutationFn: () => estimateApi.create(r.id, { estimatedDays: Number(days), operationIds: opIds,
      parts: lines.map((l) => ({ partId: l.part.id, quantity: l.quantity })) }),
    onSuccess: (e) => { setLines([]); ok(`Чернетку кошторису v${e.versionNo} створено: ${money(e.totalAmount)}`); },
    onError: fail,
  });
  const labor = r.operations.filter((o) => opIds.includes(o.id)).reduce((s, o) => s + Number(o.laborCost), 0);
  const partsSum = lines.reduce((s, l) => s + Number(l.part.unitPrice) * l.quantity, 0);
  return (
    <Card sx={{ border: 1, borderColor: 'primary.light' }}>
      <CardHeader title="Конструктор кошторису" subheader="Роботи беруться з операцій, запчастини — зі складу. Суму розраховує сервер." />
      <CardContent>
        <Typography variant="subtitle2">Роботи</Typography>
        {r.operations.length === 0 && <Typography color="text.secondary" variant="body2">Додайте операції ремонту вище</Typography>}
        {r.operations.map((o) => (
          <Stack key={o.id} direction="row" alignItems="center">
            <Checkbox checked={opIds.includes(o.id)}
              onChange={(e) => setOpIds(e.target.checked ? [...opIds, o.id] : opIds.filter((x) => x !== o.id))} />
            <Typography sx={{ flex: 1 }}>{o.name}</Typography><Typography>{money(o.laborCost)}</Typography>
          </Stack>
        ))}
        <Divider sx={{ my: 2 }} />
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Запчастини</Typography>
        {lines.map((l, i) => (
          <Stack key={l.part.id} direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
            <Typography sx={{ flex: 1 }}>{l.part.name} <Typography component="span" variant="caption" color="text.secondary">
              ({l.part.sku}, доступно {l.part.availableQuantity})</Typography></Typography>
            <TextField size="small" type="number" value={l.quantity} sx={{ width: 80 }} inputProps={{ min: 1, max: 100 }}
              onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x)))} />
            <Typography sx={{ width: 100, textAlign: 'right' }}>{money(l.part.unitPrice * l.quantity)}</Typography>
            <IconButton size="small" onClick={() => setLines(lines.filter((_, j) => j !== i))}><DeleteIcon fontSize="small" /></IconButton>
          </Stack>
        ))}
        <Autocomplete size="small" options={(parts.data?.content ?? []).filter((p) => !lines.some((l) => l.part.id === p.id))}
          getOptionLabel={(p) => `${p.name} (${p.sku}) — ${money(p.unitPrice)}, доступно ${p.availableQuantity}`}
          onInputChange={(_, v) => setSearch(v)} value={null} blurOnSelect
          onChange={(_, p) => p && setLines([...lines, { part: p, quantity: 1 }])}
          renderInput={(params) => <TextField {...params} label="Додати запчастину зі складу" />} />
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
          <TextField size="small" label="Термін, днів" type="number" value={days} onChange={(e) => setDays(e.target.value)} sx={{ width: 140 }} inputProps={{ min: 1, max: 90 }} />
          <Box sx={{ flex: 1 }} />
          <Typography>Роботи {money(labor)} + запчастини {money(partsSum)} = <b>{money(labor + partsSum)}</b></Typography>
          <Button variant="contained" disabled={(opIds.length === 0 && lines.length === 0) || Number(days) < 1 || create.isPending}
            onClick={() => create.mutate()}>Зберегти чернетку</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

function EstimatesCard({ r, canSend, canDecide, ok, fail }: CardProps & { canSend: boolean; canDecide: boolean }) {
  const [rejecting, setRejecting] = useState<Estimate | null>(null);
  const [approving, setApproving] = useState<Estimate | null>(null);
  const send = useMutation({ mutationFn: (id: number) => estimateApi.send(id), onSuccess: () => ok('Кошторис надіслано клієнту'), onError: fail });
  const approve = useMutation({ mutationFn: (id: number) => estimateApi.approve(id),
    onSuccess: () => { setApproving(null); ok('Кошторис погоджено'); }, onError: (e) => { setApproving(null); fail(e); } });
  const reject = useMutation({ mutationFn: ({ id, c }: { id: number; c: string }) => estimateApi.reject(id, c),
    onSuccess: () => { setRejecting(null); ok('Кошторис відхилено'); }, onError: (e) => { setRejecting(null); fail(e); } });
  if (r.estimates.length === 0) return null;
  return (
    <Card>
      <CardHeader title="Кошториси" />
      <CardContent>
        <Stack spacing={2}>
          {r.estimates.map((e, idx) => (
            <Box key={e.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2, opacity: idx === 0 ? 1 : 0.7 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle1" fontWeight={700}>Версія {e.versionNo}</Typography>
                <Chip size="small" label={ESTIMATE_STATUS_LABEL[e.status]}
                  color={e.status === 'APPROVED' ? 'success' : e.status === 'REJECTED' ? 'error' : e.status === 'SENT' ? 'warning' : 'default'} />
                <Typography variant="caption" color="text.secondary">{e.createdByName} · {dateTime(e.sentAt ?? e.createdAt)} · термін {e.estimatedDays} дн.</Typography>
              </Stack>
              <Table size="small">
                <TableBody>
                  {e.items.map((i) => (
                    <TableRow key={i.id}>
                      <TableCell>{i.itemType === 'LABOR' ? 'Робота' : 'Запчастина'}</TableCell>
                      <TableCell>{i.description}</TableCell>
                      <TableCell align="right">{i.quantity} × {money(i.unitPrice)}</TableCell>
                      <TableCell align="right">{money(i.lineTotal)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell colSpan={3} align="right"><b>Разом</b></TableCell>
                    <TableCell align="right"><b>{money(e.totalAmount)}</b></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              {e.approval && (
                <Alert sx={{ mt: 1 }} severity={e.approval.decision === 'APPROVED' ? 'success' : 'error'}>
                  {e.approval.decision === 'APPROVED' ? 'Погоджено' : 'Відхилено'} клієнтом {e.approval.clientName} · {dateTime(e.approval.decidedAt)}
                  {e.approval.comment && <> · «{e.approval.comment}»</>}
                </Alert>
              )}
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                {idx === 0 && e.status === 'DRAFT' && canSend && (
                  <Button variant="contained" disabled={send.isPending} onClick={() => send.mutate(e.id)}>Надіслати на погодження</Button>
                )}
                {idx === 0 && e.status === 'DRAFT' && !r.diagnostic && <Typography variant="caption" color="error">Спочатку заповніть діагностику</Typography>}
                {idx === 0 && e.status === 'SENT' && canDecide && (
                  <>
                    <Button variant="contained" color="success" onClick={() => setApproving(e)}>Погодити {money(e.totalAmount)}</Button>
                    <Button variant="outlined" color="error" onClick={() => setRejecting(e)}>Відхилити</Button>
                  </>
                )}
              </Stack>
            </Box>
          ))}
        </Stack>
      </CardContent>
      <ConfirmDialog open={!!approving} title="Погодити кошторис?" busy={approve.isPending}
        text={`Сума ${money(approving?.totalAmount)}. Після погодження майстер почне ремонт.`} confirmText="Погодити"
        onClose={() => setApproving(null)} onConfirm={() => approving && approve.mutate(approving.id)} />
      <ConfirmDialog open={!!rejecting} title="Відхилити кошторис" withComment commentRequired busy={reject.isPending}
        text="Вкажіть причину — майстер зможе підготувати новий кошторис." confirmText="Відхилити"
        onClose={() => setRejecting(null)} onConfirm={(c) => rejecting && reject.mutate({ id: rejecting.id, c })} />
    </Card>
  );
}
