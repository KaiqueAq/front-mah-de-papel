import { TestBed } from '@angular/core/testing';
import { PedidoService } from './pedido.service';
import { CatalogoService } from './catalogo.service';

describe('PedidoService', () => {
  let service: PedidoService;
  let catalogo: CatalogoService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PedidoService);
    catalogo = TestBed.inject(CatalogoService);
  });

  it('deve ser criado com pedidos de exemplo', () => {
    expect(service).toBeTruthy();
    expect(service.pedidos().length).toBeGreaterThan(0);
  });

  it('deve adicionar produtos ao rascunho sem duplicar e calcular o total', () => {
    const caneca = catalogo.getProdutos()[1];
    service.adicionarProduto(caneca);
    service.adicionarProduto(caneca);
    expect(service.itens().length).toBe(1);
    service.alterarQuantidade(0, 3);
    expect(service.total()).toBeCloseTo(45.9 * 3, 2);
  });

  it('deve limitar a quantidade entre 1 e 999', () => {
    service.adicionarProduto(catalogo.getProdutos()[0]);
    service.alterarQuantidade(0, 0);
    expect(service.itens()[0].quantidade).toBe(1);
    service.alterarQuantidade(0, 5000);
    expect(service.itens()[0].quantidade).toBe(999);
  });

  it('deve consultar pedido pelo código e telefone', () => {
    expect(service.consultar('mah-demo0001', '71988887777')?.cliente).toBe('Ana Souza');
    expect(service.consultar('MAH-DEMO0001', '71000000000')).toBeUndefined();
  });

  it('deve atualizar o status de um pedido', () => {
    service.atualizarStatus(1, 'Finalizado');
    expect(service.pedidos().find((p) => p.id === 1)?.status).toBe('Finalizado');
  });

  it('não deve permitir fins de semana, dias lotados ou bloqueados', () => {
    service.adicionarProduto(catalogo.getProdutos()[3]);
    const livre = service.proximoDiaUtil(40);
    expect(service.disponivel(livre)).toBe(true);
    expect(service.disponivel(service.proximoDiaUtil(25))).toBe(false); // dia lotado de exemplo
    service.alternarBloqueio(livre);
    expect(service.disponivel(livre)).toBe(false);
    const sabado = new Date();
    sabado.setDate(sabado.getDate() + ((6 - sabado.getDay() + 7) % 7 || 7) + 14);
    expect(service.disponivel(service.chave(sabado))).toBe(false);
  });

  it('deve criar um pedido novo com código MAH- e status Novo', () => {
    service.adicionarProduto(catalogo.getProdutos()[0]);
    service.rascunho.cliente = 'Teste';
    service.rascunho.telefone = '(71) 99999-0000';
    const antes = service.pedidos().length;
    const pedido = service.criarPedido();
    expect(pedido.codigo).toMatch(/^MAH-[0-9A-F]{20}$/);
    expect(pedido.status).toBe('Novo');
    expect(service.pedidos().length).toBe(antes + 1);
  });
});
