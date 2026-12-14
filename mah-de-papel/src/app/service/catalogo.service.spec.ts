import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogoService } from './catalogo.service';
import { Produto } from '../model/produto.model';

const produtos: Produto[] = [
  { id: 1, nome: 'Cartão', descricao: 'Descrição', prazo: '10 dias úteis', preco: 39.9, imagem: 'assets/cartao.png', alt: 'Cartão', arte: 'cartoes' },
  { id: 2, nome: 'Caneca', descricao: 'Descrição', prazo: '7 dias úteis', preco: 45.9, imagem: 'assets/caneca.png', alt: 'Caneca', arte: 'caneca' },
  { id: 3, nome: 'Caderno', descricao: 'Descrição', prazo: '12 dias úteis', preco: 59.9, imagem: 'assets/caderno.png', alt: 'Caderno', arte: 'caderno' },
  { id: 4, nome: 'Adesivos', descricao: 'Descrição', prazo: '7 dias úteis', preco: 29.9, imagem: 'assets/adesivos.png', alt: 'Adesivos', arte: 'memorias' },
  { id: 5, nome: 'Embalagem', descricao: 'Descrição', prazo: '10 dias úteis', preco: 49.9, imagem: 'assets/embalagem.png', alt: 'Embalagem', arte: 'cartoes' },
  { id: 6, nome: 'Tag', descricao: 'Descrição', prazo: '7 dias úteis', preco: 24.9, imagem: 'assets/tag.png', alt: 'Tag', arte: 'caderno' },
];
const resposta = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => body === undefined ? '' : JSON.stringify(body) }) as Response;

describe('CatalogoService conectado à API', () => {
  let service: CatalogoService;
  let requisicao: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    requisicao = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.endsWith('/produtos') && method === 'GET') return resposta(produtos);
      if (url.endsWith('/produtos') && method === 'POST') return resposta({ ...JSON.parse(String(init?.body)), id: 7 }, 201);
      if (/\/produtos\/\d+$/.test(url) && method === 'PUT') return resposta({ ...JSON.parse(String(init?.body)), id: Number(url.split('/').pop()) });
      if (method === 'DELETE') return resposta(undefined, 204);
      return resposta({}, 404);
    });
    vi.stubGlobal('fetch', requisicao);
    TestBed.configureTestingModule({});
    service = TestBed.inject(CatalogoService);
  });

  afterEach(() => vi.unstubAllGlobals());
  it('carrega o catálogo público e mantém projetos e banners locais', async () => {
    await service.carregarProdutos();
    expect(service.getProdutos()).toHaveLength(6);
    expect(service.getDestaques()).toHaveLength(3);
    expect(service.getProjetos()).toHaveLength(3);
    expect(service.getBanners().length).toBeGreaterThan(0);
  });
  it('cria, edita e remove produtos pela API', async () => {
    const base = produtos[0];
    const novo = await service.salvarProduto({ ...base, nome: 'Marcador de página', id: undefined });
    expect(novo.id).toBe(7);
    const atualizado = await service.salvarProduto({ ...novo, preco: 12 });
    expect(atualizado.preco).toBe(12);
    await service.removerProduto(novo.id);
    expect(requisicao).toHaveBeenCalledTimes(4);
  });
  it('detecta nomes duplicados sem diferenciar caixa', () => {
    expect(service.nomeJaExiste('caneca')).toBe(true);
    expect(service.nomeJaExiste('Outro nome')).toBe(false);
  });
});