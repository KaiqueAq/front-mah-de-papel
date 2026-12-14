import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Pedido } from '../../model/pedido.model';
import { PedidoService } from '../../service/pedido.service';
import { AcompanharPedidoComponent } from './acompanhar-pedido.component';

const pedido: Pedido = {
  id: 0, codigo: 'MAH-ABCDEF1234', cliente: '', telefone: '', email: '', tema: '', nomeFrase: '', paleta: '',
  observacoes: '', linkReferencia: '', nomeArquivoReferencia: '', arquivoReferencia: '', dataDesejada: '2027-01-15',
  itens: [{ produtoId: 2, nome: 'Caneca personalizada', quantidade: 1, preco: 45.9, prazo: '7 a 12 dias úteis' }],
  valor: 45.9, criadoEm: '2026-12-13T15:00:00Z', status: 'Em Produção', temArquivoReferencia: false,
};

describe('AcompanharPedidoComponent por telefone', () => {
  const pedidos = {
    consultar: vi.fn(),
    resumoItens: (p: Pedido) => p.itens.map((item) => `${item.nome} (qtd. ${item.quantidade})`).join(' | '),
    lerDia: (chave: string) => new Date(`${chave}T12:00:00`),
  };
  function criar() { const fixture = TestBed.createComponent(AcompanharPedidoComponent); fixture.detectChanges(); return fixture; }

  beforeEach(async () => {
    pedidos.consultar.mockReset();
    await TestBed.configureTestingModule({
      imports: [AcompanharPedidoComponent],
      providers: [provideRouter([]), { provide: PedidoService, useValue: pedidos }],
    }).compileComponents();
  });

  it('deve criar', () => expect(criar().componentInstance).toBeTruthy());
  it('solicita apenas o telefone', async () => {
    const comp = criar().componentInstance;
    await comp.consultar();
    expect(comp.mensagem()).toContain('telefone');
    expect(comp.pedido()).toBeNull();
  });
  it('exibe mensagem quando o telefone não tem pedidos', async () => {
    pedidos.consultar.mockRejectedValue(new Error('Pedido não encontrado'));
    const comp = criar().componentInstance;
    comp.telefone = '71900000000'; await comp.consultar();
    expect(comp.mensagem()).toContain('Pedido não encontrado');
    expect(comp.pedidos()).toHaveLength(0);
  });
  it('exibe o pedido encontrado e a linha do tempo pelo telefone', async () => {
    pedidos.consultar.mockResolvedValue([pedido]);
    const fixture = criar(); const comp = fixture.componentInstance;
    comp.telefone = '(71) 98888-7777'; await comp.consultar(); fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#lookup-code')).toBeNull();
    expect(el.querySelector('#lookup-phone')).toBeTruthy();
    expect(el.querySelector('#lookup-result')).toBeTruthy();
    expect(el.querySelectorAll('.timeline-item').length).toBe(5);
    expect(el.querySelector('.timeline-item.current strong')?.textContent).toContain('Em Produção');
  });
  it('permite selecionar qual pedido acompanhar quando há mais de um', async () => {
    pedidos.consultar.mockResolvedValue([pedido, { ...pedido, codigo: 'MAH-ZYXWVUTSRQ', status: 'Finalizado' }]);
    const fixture = criar(); const comp = fixture.componentInstance;
    comp.telefone = '(71) 98888-7777'; await comp.consultar(); fixture.detectChanges();
    comp.selecionarPedido({ target: { value: 'MAH-ZYXWVUTSRQ' } } as unknown as Event);
    expect(comp.pedido()?.status).toBe('Finalizado');
  });
});
