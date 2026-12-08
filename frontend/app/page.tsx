'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DocumentSummary, listDocuments, searchDocuments, uploadDocuments } from '@/lib/api';

export default function HomePage() {
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const data = await listDocuments();
    setDocs(data.items);
  }

  useEffect(() => {
    refresh().catch((e) => setError(String(e)));
    const id = setInterval(() => {
      refresh().catch(() => undefined);
    }, 5000);
    return () => clearInterval(id);
  }, []);

  async function onUpload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setError(null);
    try {
      await uploadDocuments(files);
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setUploading(false);
    }
  }

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return refresh();
    const res = await searchDocuments(query.trim());
    const ids = new Set(
      res.items.map((item) => (item as { id?: string; documentId?: string }).id ?? (item as { documentId?: string }).documentId),
    );
    if (ids.size) {
      setDocs(docs.filter((d) => ids.has(d.id)));
    }
  }

  return (
    <main>
      <h1>AI Document Intelligence</h1>
      <p>Upload invoices, receipts, PDFs, images, Excel, and CSV files for automated extraction and validation.</p>

      <div className="card">
        <h2>Upload documents</h2>
        <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff,.xlsx,.xls,.csv" onChange={(e) => onUpload(e.target.files)} />
        {uploading && <p>Uploading…</p>}
        {error && <p style={{ color: 'crimson' }}>{error}</p>}
      </div>

      <div className="card">
        <form onSubmit={onSearch} style={{ display: 'flex', gap: '0.5rem' }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by supplier, invoice #, keywords…" />
          <button type="submit">Search</button>
        </form>
      </div>

      <h2>Recent documents</h2>
      {docs.map((doc) => (
        <DocumentCard doc={doc} key={doc.id} />
      ))}
    </main>
  );
}

function DocumentCard({ doc }: { doc: DocumentSummary }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
        <div>
          <strong>{doc.originalName}</strong>
          <StatusBadge status={doc.status} />
          {doc.invoice?.invoiceNumber && <div>Invoice #: {doc.invoice.invoiceNumber}</div>}
          {doc.invoice?.total && <div>Total: {doc.invoice.total}</div>}
        </div>
        <Link className="button" href={`/documents/${doc.id}`}>Open</Link>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cls = status.toLowerCase();
  return <span className={`badge ${cls}`}>{status}</span>;
}