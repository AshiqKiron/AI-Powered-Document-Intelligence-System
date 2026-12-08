'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DocumentDetail, correctDocument, getDocument, reprocessDocument } from '@/lib/api';

export default function DocumentPage() {
  const params = useParams<{ id: string }>();
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const data = await getDocument(params.id);
    setDoc(data);
    setForm({
      invoiceNumber: data.invoice?.invoiceNumber ?? '',
      invoiceDate: data.invoice?.invoiceDate ?? '',
      supplierName: data.invoice?.supplierName ?? '',
      customerName: data.invoice?.customerName ?? '',
      subtotal: data.invoice?.subtotal ?? '',
      tax: data.invoice?.tax ?? '',
      total: data.invoice?.total ?? '',
      currency: data.invoice?.currency ?? '',
    });
  }

  useEffect(() => {
    load().catch((e) => setError(String(e)));
    const id = setInterval(() => {
      load().catch(() => undefined);
    }, 4000);
    return () => clearInterval(id);
  }, [params.id]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    await correctDocument(params.id, {
      invoiceNumber: form.invoiceNumber || undefined,
      invoiceDate: form.invoiceDate || undefined,
      supplierName: form.supplierName || undefined,
      customerName: form.customerName || undefined,
      subtotal: form.subtotal ? Number(form.subtotal) : undefined,
      tax: form.tax ? Number(form.tax) : undefined,
      total: form.total ? Number(form.total) : undefined,
      currency: form.currency || undefined,
    });
    await load();
  }

  if (!doc) return <main>Loading…</main>;

  return (
    <main>
      <Link href="/">← Back</Link>
      <h1>{doc.originalName}</h1>
      <p>Status: <strong>{doc.status}</strong></p>
      {doc.jobs?.[0]?.errorMessage && <p style={{ color: 'crimson' }}>{doc.jobs[0].errorMessage}</p>}
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      <button type="button" onClick={() => reprocessDocument(params.id).then(load)}>Reprocess</button>

      <ValidationIssues issues={doc.validationIssues} />

      <div className="card">
        <h2>Extracted invoice</h2>
        <form onSubmit={onSave} style={{ display: 'grid', gap: '0.6rem', maxWidth: 520 }}>
          {Object.entries(form).map(([key, value]) => (
            <label key={key}>
              {key}
              <input value={value} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </label>
          ))}
          <button type="submit">Save corrections</button>
        </form>
      </div>

      {doc.invoice?.lineItems?.length ? (
        <div className="card">
          <h2>Line items</h2>
          <table width="100%">
            <thead>
              <tr>
                <th align="left">Description</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {doc.invoice.lineItems.map((li, idx) => (
                <tr key={idx}>
                  <td>{li.description}</td>
                  <td>{li.quantity}</td>
                  <td>{li.unitPrice}</td>
                  <td>{li.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {doc.extractedText ? (
        <div className="card">
          <h2>Extracted text (preview)</h2>
          <pre style={{ whiteSpace: 'pre-wrap', maxHeight: 320, overflow: 'auto' }}>{doc.extractedText.slice(0, 8000)}</pre>
        </div>
      ) : null}
    </main>
  );
}

function ValidationIssues({ issues }: { issues: DocumentDetail['validationIssues'] }) {
  if (!issues?.length) return null;
  return (
    <div className="card">
      <h2>Validation issues</h2>
      <ul>
        {issues.map((issue, i) => (
          <li key={i}><strong>{issue.severity}</strong> [{issue.code}] {issue.message}</li>
        ))}
      </ul>
    </div>
  );
}