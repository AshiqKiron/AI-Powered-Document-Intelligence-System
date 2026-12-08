import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { SearchService } from './search.service';

@ApiTags('search')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('search')
export class SearchController {
  constructor(private readonly search: SearchService) {}

  @Get()
  searchAll(
    @Query('q') q: string,
    @Query('mode') mode: 'keyword' | 'semantic' = 'keyword',
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const p = Number(page) || 1;
    const l = Number(limit) || 20;
    if (!q?.trim()) {
      return { items: [], query: q };
    }
    if (mode === 'semantic') {
      return this.search.semanticSearch(q, p, l);
    }
    return this.search.keywordSearch(q, p, l);
  }
}