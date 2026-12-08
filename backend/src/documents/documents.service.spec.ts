import { DocumentType } from '@prisma/client';
import { DocumentsService } from './documents.service';

describe('DocumentsService', () => {
  const service = new DocumentsService({} as never, {} as never, {} as never);

  it('maps pdf mime to PDF type', () => {
    expect(service.detectType('application/pdf')).toBe(DocumentType.PDF);
  });

  it('maps csv mime', () => {
    expect(service.detectType('text/csv')).toBe(DocumentType.CSV);
  });
});