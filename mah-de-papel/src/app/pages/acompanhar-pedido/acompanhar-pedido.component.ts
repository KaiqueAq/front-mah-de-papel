import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PedidoService } from '../../service/pedido.service';
import { CLASSE_STATUS, Pedido, STATUS_PEDIDO, StatusPedido } from '../../model/pedido.model';

interface EtapaLinhaDoTempo {
  status: StatusPedido;
  descricao: string;
  situacao: 'completed' | 'current' | 'pending';
}

const DESCRICOES: Record<StatusPedido, string> = {
  'Novo': 'Recebemos a sua solicitação e ela está em análise.',
  'Aguardando Pagamento': 'Valor e prazo confirmados; aguardando o pagamento para iniciar.',
  'Em Produção': 'Sua peça está sendo criada com todo o carinho.',
  'Aguardando Aprovação': 'A arte está pronta e aguarda a sua aprovação.',
  'Finalizado': 'Tudo pronto! Seu pedido foi finalizado.',
};

@Component({
  selector: 'app-acompanhar-pedido',
  imports: [FormsModule, CurrencyPipe, DatePipe],
  templateUrl: './acompanhar-pedido.component.html',
  styleUrl: './acompanhar-pedido.component.css',
})
export class AcompanharPedidoComponent implements OnInit {
  private readonly pedidos = inject(PedidoService);
  private readonly rota = inject(ActivatedRoute);

  codigo = '';
  telefone = '';

  readonly pedido = signal<Pedido | null>(null);
  readonly mensagem = signal('');
  readonly classeStatus = CLASSE_STATUS;

  ngOnInit(): void {
    const params = this.rota.snapshot.queryParamMap;
    this.codigo = params.get('codigo') ?? '';
    this.telefone = params.get('telefone') ?? '';
    if (this.codigo && this.telefone) {
      this.consultar();
      if (this.pedido()) this.mensagem.set(`Encomenda confirmada e registrada! Seu código é ${this.pedido()!.codigo}. Guarde-o para consultar novamente.`);
    }
  }

  usarExemplo(): void {
    this.codigo = 'MAH-DEMO0001';
    this.telefone = '(71) 98888-7777';
    this.consultar();
  }

  consultar(): void {
    this.pedido.set(null);
    if (!this.codigo.trim() || !this.telefone.trim()) {
      this.mensagem.set('Informe o código do pedido e o telefone usado na encomenda.');
      return;
    }
    const achado = this.pedidos.consultar(this.codigo, this.telefone);
    if (!achado) {
      this.mensagem.set('Pedido não encontrado. Confira o código e o telefone informado na encomenda.');
      return;
    }
    this.mensagem.set('');
    this.pedido.set(achado);
  }

  resumo(p: Pedido): string { return this.pedidos.resumoItens(p); }

  dia(chave: string): Date | null { return this.pedidos.lerDia(chave); }

  linhaDoTempo(p: Pedido): EtapaLinhaDoTempo[] {
    const atual = STATUS_PEDIDO.indexOf(p.status);
    return STATUS_PEDIDO.map((status, i) => ({
      status,
      descricao: DESCRICOES[status],
      situacao: i < atual ? 'completed' : i === atual ? 'current' : 'pending',
    }));
  }
}
