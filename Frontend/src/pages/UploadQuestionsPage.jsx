import { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage, unwrap } from '../api/client.js';
import { Alert, PageHeader } from '../components/ui.jsx';
import { plural } from '../utils/format.js';

export default function UploadQuestionsPage() {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const choose = (next) => { if (next) { setFile(next); setResult(null); setError(''); } };
  const download = async () => {
    setError('');
    try {
      const { data } = await api.get('/manage/questions/sample', { responseType: 'blob' });
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: 'question-upload-sample.xlsx' });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch { setError('The sample file could not be downloaded. Please try again.'); }
  };
  const upload = async () => {
    setBusy(true); setError(''); setResult(null);
    const form = new FormData();
    form.append('file', file);
    try { setResult(unwrap(await api.post('/manage/questions/import', form, { timeout: 120000 }))); setFile(null); }
    catch (failure) { setError(getErrorMessage(failure)); } finally { setBusy(false); }
  };

  return <div className="page-stack">
    <PageHeader icon={FileSpreadsheet} title="Upload from Excel" description="Add many questions at once."><Link className="button secondary" to="/manage/questions">Question bank</Link></PageHeader>
    <div className="upload-grid">
      <section className="card"><span className="step-number">1</span><h2>Download the sample file</h2><p>It has the right columns, three example rows, and a sheet that explains how to fill it.</p><button className="button secondary" onClick={download}><Download size={17} /> Download sample</button></section>
      <section className="card"><span className="step-number">2</span><h2>Fill it in Excel</h2><p>One question in each row. The class, subject and chapter must already be in <Link to="/manage/chapters">Set up</Link>.</p></section>
      <section className="card"><span className="step-number">3</span><h2>Upload it here</h2><p>Correct rows are saved. Rows with mistakes are listed so you can fix them.</p></section>
    </div>
    <section className="card">
      <label className="drop-zone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); choose(event.dataTransfer.files[0]); }}>
        <input className="visually-hidden" type="file" onChange={(event) => { choose(event.target.files[0]); event.target.value = ''; }} />
        {file ? <FileSpreadsheet size={30} /> : <UploadCloud size={30} />}<strong>{file ? file.name : 'Choose an Excel file, or drop it here'}</strong><small>{file ? 'Click to choose another file' : '.xlsx, up to 10 MB'}</small>
      </label>
      <div className="form-actions"><button className="button primary" disabled={!file || busy} onClick={upload}>{busy ? 'Checking the rows…' : 'Upload questions'}</button></div>
      <Alert>{error}</Alert>
    </section>
    {result && <section className="card table-card" role="status">
      <div className="upload-summary"><span className="good"><CheckCircle2 size={18} /> {plural(result.saved, 'question')} saved</span>{result.failed > 0 && <span className="bad">{plural(result.failed, 'row')} not saved</span>}</div>
      {result.failed > 0 && <><p className="upload-hint">Correct these rows in your file and upload it again. Questions already saved are not added twice.</p>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Excel row</th><th>Question</th><th>Reason</th></tr></thead><tbody>{result.errors.map((row) => <tr key={row.row}><td><strong>{row.row}</strong></td><td>{row.question || <span className="muted">—</span>}</td><td><ul className="reasons">{row.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></td></tr>)}</tbody></table></div></>}
    </section>}
  </div>;
}
