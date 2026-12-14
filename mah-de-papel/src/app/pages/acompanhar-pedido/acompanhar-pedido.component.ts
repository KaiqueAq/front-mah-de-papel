import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Pedido } from '../../model/pedido.model';
import { PedidoService } from '../../service/pedido.service';
import { CLASSE_STATUS, STATUS_PEDIDO, StatusPedido } from '../../model/pedido.model';

interface EtapaLinhaDoTempo { status: StatusPedido; descricao: string; situacao: 'completed' | 'current' | 'pending'; }
const DESCRICOES: Record<StatusPedido, string> = {
  'Novo': 'Recebemos a sua solicitação e ela está em análise.',
  'Aguardando Pagamento': 'Valor e prazo confirmados; aguardando o pagamento para iniciar.',
  'Em Produção': 'Sua peça está sendo criada com todo o carinho.',
  'Aguardando Aprovação': 'A arte está pronta e aguarda a sua aprovação.',
  'Finalizado': 'Tudo pronto! Seu pedido foi finalizado.',
};

@Component({ selector: 'app-acompanhar-pedido', imports: [FormsModule, CurrencyPipe, DatePipe], templateUrl: './acompanhar-pedido.component.html', styleUrl: './acompanhar-pedido.component.css' })
export class AcompanharPedidoComponent implements OnInit {
  private readonly pedidosService = inject(PedidoService);
  private readonly rota = inject(ActivatedRoute);
  telefone = '';
  readonly pedidos = signal<Pedido[]>([]);
  readonly pedido = signal<Pedido | null>(null);
  readonly mensagem = signal('');
  readonly classeStatus = CLASSE_STATUS;

  ngOnInit(): void {
    this.telefone = this.rota.snapshot.queryParamMap.get('telefone') ?? '';
    if (this.telefone) void this.consultar();
  }

  async consultar(): Promise<void> {
    this.pedidos.set([]); this.pedido.set(null);
    if (!this.telefone.trim()) { this.mensagem.set('Informe o telefone usado na encomenda.'); return; }
    try {
      const encontrados = await this.pedidosService.consultar(this.telefone);
      this.pedidos.set(encontrados); this.pedido.set(encontrados[0]); this.mensagem.set('');
    } catch (erro) {
      this.mensagem.set(erro instanceof Error ? erro.message : 'Não encontramos pedidos para esse telefone.');
    }
  }

  selecionarPedido(evento: Event): void {
    const codigo = (evento.target as HTMLSelectElement).value;
    this.pedido.set(this.pedidos().find((pedido) => pedido.codigo === codigo) ?? null);
  }
  resumo(p: Pedido): string { return this.pedidosService.resumoItens(p); }
  dia(chave: string): Date | null { return this.pedidosService.lerDia(chave); }
  linhaDoTempo(p: Pedido): EtapaLinhaDoTempo[] {
    const atual = STATUS_PEDIDO.indexOf(p.status);
    return STATUS_PEDIDO.map((status, i) => ({ status, descricao: DESCRICOES[status], situacao: i < atual ? 'completed' : i === atual ? 'current' : 'pending' }));
  }
}