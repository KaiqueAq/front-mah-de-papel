import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FazerEncomendaComponent } from './fazer-encomenda.component';
import { PedidoService } from '../../service/pedido.service';
import { CatalogoService } from '../../service/catalogo.service';

describe('FazerEncomendaComponent', () => {
  function criar() {
    const fixture = TestBed.createComponent(FazerEncomendaComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FazerEncomendaComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('deve criar e mostrar a introdução e a 1ª etapa', () => {
    const fixture = criar();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#order-intro-image')).toBeTruthy();
    expect(el.querySelectorAll('.choice').length).toBe(6);
    expect(el.textContent).toContain('O que vamos criar?');
  });

  it('não deve avançar sem escolher produto', () => {
    const fixture = criar();
    fixture.componentInstance.proxima();
    expect(fixture.componentInstance.etapa()).toBe(0);
    expect(fixture.componentInstance.erros()['etapa']).toContain('Escolha um produto');
  });

  it('deve avançar após escolher produto e exigir campos da personalização', () => {
    const fixture = criar();
    const comp = fixture.componentInstance;
    comp.alternarProduto(1);
    comp.proxima();
    expect(comp.etapa()).toBe(1);
    comp.proxima();
    expect(comp.etapa()).toBe(1);
    expect(comp.erros()['tema']).toBeTruthy();
  });

  it('deve concluir uma encomenda completa e exibir o código', () => {
    const fixture = criar();
    const comp = fixture.componentInstance;
    const pedidos = TestBed.inject(PedidoService);
    comp.alternarProduto(4);
    comp.proxima();
    Object.assign(pedidos.rascunho, { tema: 'Flores', nomeFrase: 'Para Ana', paleta: 'azul' });
    comp.proxima();
    comp.proxima(); // referências (opcional)
    expect(comp.etapa()).toBe(3);
    pedidos.rascunho.dataDesejada = pedidos.proximoDiaUtil(40);
    comp.proxima();
    Object.assign(pedidos.rascunho, { cliente: 'Ana', telefone: '(71) 99999-0000', email: 'ana@exemplo.com' });
    comp.proxima();
    expect(comp.etapa()).toBe(5);
    comp.proxima();
    fixture.detectChanges();
    expect(comp.confirmado()?.codigo).toMatch(/^MAH-/);
    expect((fixture.nativeElement as HTMLElement).querySelector('.confirmation code')?.textContent).toContain('MAH-');
  });

  it('deve rejeitar link de referência inválido', () => {
    const fixture = criar();
    const comp = fixture.componentInstance;
    const pedidos = TestBed.inject(PedidoService);
    pedidos.adicionarProduto(TestBed.inject(CatalogoService).getProdutos()[0]);
    comp.irPara(2);
    pedidos.rascunho.linkReferencia = 'nao-e-link';
    comp.proxima();
    expect(comp.etapa()).toBe(2);
    expect(comp.erros()['linkReferencia']).toBeTruthy();
  });

  it('deve mostrar quando um arquivo de referência foi anexado', () => {
    const fixture = criar();
    const pedidos = TestBed.inject(PedidoService);
    pedidos.rascunho.nomeArquivoReferencia = 'painel.png';
    pedidos.rascunho.arquivoReferencia = 'data:image/png;base64,aGVsbG8=';
    const referencia = fixture.componentInstance.linhasRevisao().find((linha) => linha.rotulo === 'Referência');
    expect(referencia?.valor).toBe('Anexo incluído: painel.png');
  });
});
