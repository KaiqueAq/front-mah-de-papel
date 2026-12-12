import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AcompanharPedidoComponent } from './acompanhar-pedido.component';

describe('AcompanharPedidoComponent', () => {
  function criar() {
    const fixture = TestBed.createComponent(AcompanharPedidoComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AcompanharPedidoComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('deve criar', () => {
    expect(criar().componentInstance).toBeTruthy();
  });

  it('deve pedir os dados quando o formulário está vazio', () => {
    const comp = criar().componentInstance;
    comp.consultar();
    expect(comp.mensagem()).toContain('Informe o código');
    expect(comp.pedido()).toBeNull();
  });

  it('deve avisar quando o pedido não existe', () => {
    const comp = criar().componentInstance;
    comp.codigo = 'MAH-NAOEXISTE';
    comp.telefone = '71900000000';
    comp.consultar();
    expect(comp.mensagem()).toContain('não encontrado');
  });

  it('deve exibir o pedido de exemplo e a linha do tempo', () => {
    const fixture = criar();
    fixture.componentInstance.usarExemplo();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#lookup-result')).toBeTruthy();
    expect(el.querySelectorAll('.timeline-item').length).toBe(5);
    expect(el.querySelector('.timeline-item.current strong')?.textContent).toContain('Em Produção');
    expect(el.querySelectorAll('.timeline-item.completed').length).toBe(2);
  });
});
