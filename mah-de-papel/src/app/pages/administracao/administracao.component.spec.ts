import { TestBed } from '@angular/core/testing';
import { AdministracaoComponent } from './administracao.component';
import { PedidoService } from '../../service/pedido.service';
import { CatalogoService } from '../../service/catalogo.service';

describe('AdministracaoComponent', () => {
  function criar() {
    const fixture = TestBed.createComponent(AdministracaoComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AdministracaoComponent] }).compileComponents();
  });

  it('deve criar e mostrar os indicadores', () => {
    const fixture = criar();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#admin-pending-count')?.textContent).toBe('4');
    expect(el.querySelector('#admin-done-count')?.textContent).toBe('1');
    expect(el.querySelector('#admin-product-count')?.textContent).toBe('6');
  });

  it('deve filtrar pedidos por status', () => {
    const fixture = criar();
    fixture.componentInstance.filtroStatus.set('Finalizado');
    fixture.detectChanges();
    expect(fixture.componentInstance.pedidosFiltrados().length).toBe(1);
  });

  it('deve alterar o status de um pedido', () => {
    const fixture = criar();
    const comp = fixture.componentInstance;
    comp.mudarStatus(comp.pedidos()[0], 'Finalizado');
    expect(TestBed.inject(PedidoService).pedidos()[0].status).toBe('Finalizado');
    expect(comp.concluidos()).toBe(2);
  });

  it('deve bloquear e liberar uma data pelo calendário', () => {
    const fixture = criar();
    const comp = fixture.componentInstance;
    const chave = TestBed.inject(PedidoService).proximoDiaUtil(30);
    comp.selecionarDia(chave);
    comp.alternarBloqueio();
    expect(comp.estaBloqueado(chave)).toBe(true);
    comp.alternarBloqueio();
    expect(comp.estaBloqueado(chave)).toBe(false);
  });

  it('deve alternar entre as abas', () => {
    const fixture = criar();
    const el = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.aba.set('produtos');
    fixture.detectChanges();
    expect(el.querySelector('#admin-section-produtos')).toBeTruthy();
    expect(el.querySelectorAll('.admin-product').length).toBe(6);
    fixture.componentInstance.aba.set('clientes');
    fixture.detectChanges();
    expect(el.querySelector('#admin-section-clientes')).toBeTruthy();
  });

  it('deve cadastrar e excluir um produto', () => {
    const fixture = criar();
    const comp = fixture.componentInstance;
    const catalogo = TestBed.inject(CatalogoService);
    comp.novoProduto();
    comp.form = { ...comp.form, nome: 'Marcador', preco: 9.9, prazo: '5 dias úteis', descricao: 'Marcador de página', alt: 'Marcador' };
    comp.salvarProduto();
    expect(catalogo.getProdutos().length).toBe(7);
    comp.excluirProduto(catalogo.getProdutos()[6]);
    expect(catalogo.getProdutos().length).toBe(6);
  });

  it('deve recusar nome de produto duplicado', () => {
    const comp = criar().componentInstance;
    comp.novoProduto();
    comp.form = { ...comp.form, nome: 'Caneca personalizada', preco: 1, prazo: '1 dia', descricao: 'x', alt: 'x' };
    comp.salvarProduto();
    expect(comp.mensagemProduto()).toContain('Já existe');
  });
});
