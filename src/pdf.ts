import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Patient } from './types';
import { photoToDataUri } from './photos';

function escapeHtml(s: string): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\n/g, '<br/>');
}

function slug(s: string): string {
  return (s || 'patient')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'patient';
}

async function resolvePhotos(uris: string[]): Promise<string[]> {
  const out: string[] = [];
  for (const u of uris) {
    const d = await photoToDataUri(u);
    if (d) out.push(d);
  }
  return out;
}

function photosGridHtml(dataUris: string[]): string {
  if (!dataUris.length) return '<p class="muted">No photos</p>';
  return (
    '<div class="grid">' +
    dataUris
      .map((p) => `<div class="cell"><img src="${p}" /></div>`)
      .join('') +
    '</div>'
  );
}

export async function buildPatientHtml(p: Patient): Promise<string> {
  const initialPhotos = await resolvePhotos(p.photos);

  const reviewsSorted = [...p.reviews].sort((a, b) => (a.date < b.date ? -1 : 1));
  const reviewBlocks: string[] = [];
  for (let i = 0; i < reviewsSorted.length; i++) {
    const r = reviewsSorted[i];
    const rPhotos = await resolvePhotos(r.photos);
    reviewBlocks.push(`
      <section class="review">
        <div class="review-head">
          <span class="visit-pill">Visit ${i + 1}</span>
          <span class="visit-date">${escapeHtml(r.date)}</span>
        </div>
        <div class="kv"><span class="k">Work done</span><span class="v">${escapeHtml(r.workDone || '—')}</span></div>
        <div class="kv"><span class="k">Notes</span><span class="v">${escapeHtml(r.notes || '—')}</span></div>
        ${photosGridHtml(rPhotos)}
      </section>`);
  }

  const rows = (label: string, value: string) => `
    <tr>
      <td class="label">${escapeHtml(label)}</td>
      <td class="value">${escapeHtml(value || '—')}</td>
    </tr>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(p.name)} — Patient Profile</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif; background:#ffffff; color:#1C1C1A; padding:32px 36px; -webkit-print-color-adjust: exact; }
  .muted { color:#8A8A85; font-size:12px; }
  header { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid #1C1C1A; padding-bottom:14px; margin-bottom:24px; }
  header .overline { font-size:10px; letter-spacing:0.28em; color:#6F8E7C; font-weight:700; text-transform:uppercase; }
  header h1 { font-size:30px; letter-spacing:-0.02em; margin:4px 0 2px 0; }
  header .sub { color:#5C5C58; font-size:12px; }
  header .right { text-align:right; color:#5C5C58; font-size:11px; line-height:1.5; }
  h2 { font-size:11px; text-transform:uppercase; letter-spacing:0.26em; color:#6F8E7C; margin:22px 0 10px 0; font-weight:700; }
  table { width:100%; border-collapse:collapse; background:#fff; }
  td { padding:10px 12px; font-size:13px; vertical-align:top; border-bottom:1px solid #EAEAE6; }
  td.label { color:#8A8A85; font-size:10px; text-transform:uppercase; letter-spacing:0.16em; width:32%; }
  td.value { color:#1C1C1A; }
  .grid { display:flex; flex-wrap:wrap; gap:10px; margin-top:8px; }
  .cell { width:200px; height:160px; overflow:hidden; border-radius:10px; border:1px solid #E2E2DE; background:#F8F8F5; display:flex; align-items:center; justify-content:center; }
  .cell img { max-width:100%; max-height:100%; width:auto; height:auto; object-fit:contain; display:block; }
  .review { margin-top:14px; padding:14px 16px; border:1px solid #EAEAE6; border-radius:12px; page-break-inside: avoid; }
  .review-head { display:flex; align-items:center; gap:10px; margin-bottom:8px; }
  .visit-pill { background:#1C1C1A; color:#fff; font-size:10px; font-weight:700; letter-spacing:0.18em; text-transform:uppercase; padding:3px 8px; border-radius:6px; }
  .visit-date { color:#5C5C58; font-size:12px; font-weight:600; }
  .kv { display:flex; gap:12px; margin:4px 0; font-size:13px; }
  .kv .k { color:#8A8A85; font-size:10px; text-transform:uppercase; letter-spacing:0.14em; width:90px; flex-shrink:0; padding-top:2px; }
  .kv .v { color:#1C1C1A; flex:1; }
  footer { margin-top:28px; border-top:1px solid #EAEAE6; padding-top:10px; display:flex; justify-content:space-between; color:#8A8A85; font-size:10px; }
</style>
</head>
<body>
  <header>
    <div>
      <div class="overline">Orthodontic Patient Profile</div>
      <h1>${escapeHtml(p.name || 'Unnamed Patient')}</h1>
      <div class="sub">${escapeHtml(p.clinic || '')}${p.clinic && p.address ? ' · ' : ''}${escapeHtml(p.address || '')}</div>
    </div>
    <div class="right">
      <div><b>Generated</b> ${new Date().toLocaleString()}</div>
      <div>Dr. Sukrit · Built with Emergent</div>
    </div>
  </header>

  <h2>Personal &amp; Clinical</h2>
  <table>
    ${rows('Phone', p.phone)}
    ${rows('Address', p.address)}
    ${rows('Clinic', p.clinic)}
    ${rows('Start Date', p.startDate)}
    ${rows('Chief Complaint', p.complaint)}
    ${rows('Treatment Plan', p.treatmentPlan)}
    ${rows('Notes', p.notes)}
  </table>

  <h2>Initial Photos</h2>
  ${photosGridHtml(initialPhotos)}

  <h2>Review Appointment History (${reviewsSorted.length})</h2>
  ${reviewBlocks.length ? reviewBlocks.join('') : '<p class="muted">No review appointments recorded yet.</p>'}

  <footer>
    <span>Generated by OrthoTracker</span>
    <span>Patient ID: ${escapeHtml(p.id)}</span>
  </footer>
</body>
</html>`;
}

export async function exportPatientPdf(patient: Patient): Promise<void> {
  const html = await buildPatientHtml(patient);
  const { uri: tmpUri } = await Print.printToFileAsync({ html, base64: false });

  // Rename file so the share sheet shows a meaningful name.
  const prettyName = `${slug(patient.name)}${patient.address ? '-' + slug(patient.address) : ''}.pdf`;
  const destUri = (FileSystem.cacheDirectory || '') + prettyName;
  try {
    await FileSystem.moveAsync({ from: tmpUri, to: destUri });
  } catch {
    // fallback if move fails
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(tmpUri, { mimeType: 'application/pdf', dialogTitle: prettyName });
      return;
    }
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(destUri, { mimeType: 'application/pdf', dialogTitle: prettyName });
  }
}
