import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PedidoService } from './pedido.service';
import { CatalogoService } from './catalogo.service';
import { Pedido } from '../model/pedido.model';

const resposta = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => body === undefined ? '' : JSON.stringify(body) }) as Response;
const pedido: Pedido = {
  id: 42, codigo: 'MAH-ABCDEF1234', cliente: 'Ana Souza', telefone: '(71) 98888-7777', email: 'ana@example.com',
  tema: 'Flores', nomeFrase: 'Para Ana', paleta: 'azul', observacoes: '', linkReferencia: '', nomeArquivoReferencia: '', arquivoReferencia: '', dataDesejada: '2027-01-15',
  itens: [{ produtoId: 2, nome: 'Caneca', quantidade: 2, preco: 45.9, prazo: '7 a 12 dias úteis' }], valor: 91.8,
  criadoEm: '2026-12-13T15:00:00Z', status: 'Novo', temArquivoReferencia: false,
};
const produtosApi = [
  { id: 1, nome: 'Cartão', descricao: 'Descrição', prazo: '10 dias úteis', preco: 39.9, imagem: 'assets/cartao.png', alt: 'Cartão', arte: 'cartoes' },
  { id: 2, nome: 'Caneca', descricao: 'Descrição', prazo: '7 a 12 dias úteis', preco: 45.9, imagem: 'assets/caneca.png', alt: 'Caneca', arte: 'caneca' },
];

describe('PedidoService conectado à API', () => {
  let service: PedidoService;
  let catalogo: CatalogoService;
  let requisicao: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    requisicao = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/agenda/disponibilidade?')) return resposta([{ data: '2027-01-15', disponivel: true, bloqueada: false, contagemPedidos: 0, capacidadeMaxima: 3, prazoMinimo: '2026-12-30' }]);
      if (url.includes('/agenda/bloqueios/')) return resposta(undefined);
      if (url.endsWith('/produtos')) return resposta(produtosApi);
      if (url.endsWith('/pedidos/rastreamento')) return resposta([{ codigo: pedido.codigo, status: pedido.status, criadoEm: pedido.criadoEm, dataDesejada: pedido.dataDesejada, valor: pedido.valor, itens: pedido.itens }]);
      if (url.endsWith('/status')) return resposta({ ...pedido, status: JSON.parse(String(init?.body)).status });
      if (url.endsWith('/pedidos')) return resposta(pedido, 201);
      return resposta(pedido);
    });
    vi.stubGlobal('fetch', requisicao);
    TestBed.configureTestingModule({});
    service = TestBed.inject(PedidoService);
    catalogo = TestBed.inject(CatalogoService);
  });

  afterEach(() => vi.unstubAllGlobals());
  it('inicia sem pedidos de demonstração e mantém o rascunho de itens', () => {
    expect(service.pedidos()).toHaveLength(0);
    const caneca = catalogo.getProdutos()[1];
    service.adicionarProduto(caneca); service.adicionarProduto(caneca);
    expect(service.itens()).toHaveLength(1);
    service.alterarQuantidade(0, 3);
    expect(service.total()).toBeCloseTo(45.9 * 3, 2);
  });
  it('limita a quantidade de itens', () => {
    service.adicionarProduto(catalogo.getProdutos()[0]);
    service.alterarQuantidade(0, 0); expect(service.itens()[0].quantidade).toBe(1);
    service.alterarQuantidade(0, 5000); expect(service.itens()[0].quantidade).toBe(999);
  });
  it('busca os pedidos pelo telefone e atualiza status pela API', async () => {
    const encontrados = await service.consultar(pedido.telefone);
    expect(encontrados).toHaveLength(1);
    expect(encontrados[0].codigo).toBe(pedido.codigo);
    expect(encontrados[0].cliente).toBe('');
    const chamada = requisicao.mock.calls.find(([url]) => String(url).endsWith('/pedidos/rastreamento'));
    expect(JSON.parse(String(chamada?.[1]?.body))).toEqual({ telefone: pedido.telefone });
    const atualizado = await service.atualizarStatus(pedido.id, 'Finalizado');
    expect(atualizado.status).toBe('Finalizado');
  });
  it('consulta disponibilidade e cria o pedido por meio do backend', async () => {
    await service.carregarDisponibilidade('2027-01-15', '2027-01-15');
    expect(service.disponivel('2027-01-15')).toBe(true);
    service.adicionarProduto(catalogo.getProdutos()[1]);
    service.rascunho = { ...service.rascunho, cliente: pedido.cliente, telefone: pedido.telefone, email: pedido.email, tema: pedido.tema, nomeFrase: pedido.nomeFrase, paleta: pedido.paleta, dataDesejada: pedido.dataDesejada, nomeArquivoReferencia: 'painel.png', arquivoReferencia: 'data:image/png;base64,aGVsbG8=' };
    const criado = await service.criarPedido();
    expect(criado.codigo).toBe(pedido.codigo);
    const chamada = requisicao.mock.calls.find(([url, init]) => String(url).endsWith('/pedidos') && init?.method === 'POST');
    expect(JSON.parse(String(chamada?.[1]?.body)).itens[0]).toEqual({ produtoId: 2, quantidade: 1 });
    expect(JSON.parse(String(chamada?.[1]?.body)).nomeArquivoReferencia).toBe('painel.png');
    expect(JSON.parse(String(chamada?.[1]?.body)).arquivoReferencia).toBe('data:image/png;base64,aGVsbG8=');
  });
  it('trata o bloqueio de data quando a API retorna 200 sem corpo', async () => {
    expect(await service.alternarBloqueio('2027-01-15')).toBe(true);
    expect(service.bloqueado('2027-01-15')).toBe(true);
  });
  it('usa calendário local para datas úteis', () => {
    expect(service.diaUtil(new Date(2026, 11, 14))).toBe(true);
    expect(service.diaUtil(new Date(2026, 11, 13))).toBe(false);
  });
});
