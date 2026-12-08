const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY ?? 'dev-key-change-me';

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'x-api-key': API_KEY,
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(await res.text());
  }
  return res.json() as Promise<T>;
}

export async function listDocuments(page = 1) {
  return api<{ items: DocumentSummary[]; total: number }>(`/documents?page=${page}`);
}

export async function getDocument(id: string) {
  return api<DocumentDetail>(`/documents/${id}`);
}

export async function searchDocuments(q: string, mode: 'keyword' | 'semantic' = 'keyword') {
  return api<{ items: unknown[] }>(`/search?q=${encodeURIComponent(q)}&mode=${mode}`);
}

export async function uploadDocuments(files: FileList | File[]) {
  const form = new FormData();
  Array.from(files).forEach((f) => form.append('files', f));
  return api<{ id: string; status: string }[]>('/documents/upload', {
    method: 'POST',
    body: form,
  });
}

export async function correctDocument(id: string, body: Record<string, unknown>) {
  return api<DocumentDetail>(`/documents/${id}/corrections`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function reprocessDocument(id: string) {
  return api(`/documents/${id}/reprocess`, { method: 'POST' });
}

export type DocumentSummary = {
  id: string;
  originalName: string;
  status: string;
  createdAt: string;
  invoice?: { invoiceNumber?: string; total?: string } | null;
  _count?: { validationIssues: number };
};

export type DocumentDetail = DocumentSummary & {
  extractedText?: string | null;
  validationIssues: Array<{ code: string; message: string; severity: string }>;
  invoice?: {
    invoiceNumber?: string;
    invoiceDate?: string;
    supplierName?: string;
    customerName?: string;
    subtotal?: string;
    tax?: string;
    total?: string;
    currency?: string;
    lineItems?: Array<{
      description?: string;
      quantity?: string;
      unitPrice?: string;
      amount?: string;
    }>;
  } | null;
  jobs: Array<{ id: string; status: string; errorMessage?: string | null }>;
};