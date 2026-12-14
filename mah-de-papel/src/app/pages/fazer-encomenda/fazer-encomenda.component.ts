import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogoService } from '../../service/catalogo.service';
import { PedidoService } from '../../service/pedido.service';
import { ETAPAS_PEDIDO, Pedido } from '../../model/pedido.model';

interface CelulaCalendario {
  dia: number;
  chave: string;
  disponivel: boolean;
  lotado: boolean;
  selecionado: boolean;
}

@Component({
  selector: 'app-fazer-encomenda',
  imports: [FormsModule, CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './fazer-encomenda.component.html',
  styleUrl: './fazer-encomenda.component.css',
})
export class FazerEncomendaComponent {
  private readonly catalogo = inject(CatalogoService);
  readonly pedidos = inject(PedidoService);

  readonly imagemIntro = 'assets/' + encodeURIComponent('Ilustração da caixa de recordações na introdução de encomendas.png');

  readonly etapas = ETAPAS_PEDIDO;
  readonly diasSemana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  readonly produtos = this.catalogo.produtos;

  readonly etapa = this.pedidos.etapa;
  readonly progresso = computed(() => Math.round(((this.etapa() + 1) * 100) / this.etapas.length));

  readonly erros = signal<Record<string, string>>({});
  readonly mensagemEnvio = signal('');
  readonly nomeArquivo = signal('');
  readonly arquivoLendo = signal(false);
  readonly confirmado = signal<Pedido | null>(null);

  readonly mes = signal(this.inicioDoMes(new Date()));

  // ------------------------------------------------------------------ produtos
  selecionado(id: number): boolean { return this.pedidos.itens().some((i) => i.produtoId === id); }

  alternarProduto(id: number): void {
    const produto = this.catalogo.getProdutoPorId(id);
    if (produto) this.pedidos.alternarProduto(produto);
    this.definirErro('etapa', '');
  }

  alterarQuantidade(indice: number, evento: Event): void {
    this.pedidos.alterarQuantidade(indice, Number((evento.target as HTMLInputElement).value));
  }

  // --------------------------------------------------------------- navegação
  anterior(): void {
    this.etapa.update((e) => Math.max(0, e - 1));
  }

  irPara(etapa: number): void {
    this.etapa.set(etapa);
    if (etapa === 3) this.ajustarMes();
  }

  proxima(): void {
    if (!this.validar()) return;
    if (this.etapa() < this.etapas.length - 1) {
      this.etapa.update((e) => e + 1);
      if (this.etapa() === 3) this.ajustarMes();
      return;
    }
    this.enviar();
  }

  private async enviar(): Promise<void> {
    const data = this.pedidos.rascunho.dataDesejada;
    try {
      await this.pedidos.carregarDisponibilidade(data, data);
      if (!this.pedidos.disponivel(data)) {
        this.mensagemEnvio.set('A data escolhida não está mais disponível. Volte ao calendário e escolha outro dia útil.'); return;
      }
      this.confirmado.set(await this.pedidos.criarPedido());
      this.pedidos.limparRascunho(); this.nomeArquivo.set(''); this.mensagemEnvio.set('');
    } catch (erro) { this.mensagemEnvio.set(erro instanceof Error ? erro.message : 'Não foi possível enviar o pedido. Tente novamente.'); }
  }

  novaEncomenda(): void {
    this.confirmado.set(null);
    this.erros.set({});
    this.nomeArquivo.set('');
  }

  // ---------------------------------------------------------------- validação
  private definirErro(campo: string, mensagem: string): void {
    this.erros.update((e) => ({ ...e, [campo]: mensagem }));
  }

  private validar(): boolean {
    const r = this.pedidos.rascunho;
    let ok = true;
    const exigir = (campo: string, valor: string, mensagem: string) => {
      if (!valor.trim()) { this.definirErro(campo, mensagem); ok = false; } else this.definirErro(campo, '');
    };

    switch (this.etapa()) {
      case 0:
        if (!this.pedidos.itens().length) { this.definirErro('etapa', 'Escolha um produto para continuar.'); ok = false; }
        break;
      case 1:
        exigir('tema', r.tema, 'Conte qual é o tema.');
        exigir('nomeFrase', r.nomeFrase, 'Informe um nome ou frase.');
        exigir('paleta', r.paleta, 'Descreva as cores desejadas.');
        break;
      case 2:
        if (this.arquivoLendo()) {
          this.definirErro('arquivoReferencia', 'Aguarde o carregamento do arquivo.');
          ok = false;
        }
        if (r.linkReferencia.trim()) {
          try {
            const url = new URL(r.linkReferencia.trim());
            if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
            this.definirErro('linkReferencia', '');
          } catch {
            this.definirErro('linkReferencia', 'Informe um link válido começando com https://.');
            ok = false;
          }
        }
        break;
      case 3:
        if (!r.dataDesejada) { this.definirErro('dataDesejada', 'Selecione uma data desejada.'); ok = false; }
        else if (!this.pedidos.disponivel(r.dataDesejada)) {
          this.definirErro('dataDesejada', 'Escolha um dia útil disponível após o prazo mínimo do produto.');
          ok = false;
        } else this.definirErro('dataDesejada', '');
        break;
      case 4:
        exigir('cliente', r.cliente, 'Informe seu nome.');
        exigir('telefone', r.telefone, 'Informe um telefone para contato.');
        if (r.telefone.trim() && r.telefone.replace(/\D/g, '').length < 10) {
          this.definirErro('telefone', 'Confira o telefone, incluindo DDD.');
          ok = false;
        }
        exigir('email', r.email, 'Informe um e-mail para contato.');
        if (r.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) {
          this.definirErro('email', 'Informe um e-mail válido.');
          ok = false;
        }
        break;
    }
    return ok;
  }

  // --------------------------------------------------------------- referência
  escolherArquivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    if (!arquivo) return;
    const tiposPermitidos = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];
    if (!tiposPermitidos.includes(arquivo.type) || arquivo.size > 3 * 1024 * 1024) {
      this.erros.update((e) => ({ ...e, arquivoReferencia: 'Escolha uma imagem ou PDF de até 3 MB.' }));
      input.value = '';
      return;
    }
    this.arquivoLendo.set(true);
    this.pedidos.rascunho.nomeArquivoReferencia = '';
    this.pedidos.rascunho.arquivoReferencia = '';
    const leitor = new FileReader();
    leitor.onload = () => {
      this.pedidos.rascunho.nomeArquivoReferencia = arquivo.name;
      this.pedidos.rascunho.arquivoReferencia = String(leitor.result);
      this.nomeArquivo.set(arquivo.name);
      this.arquivoLendo.set(false);
      this.erros.update((e) => ({ ...e, arquivoReferencia: '' }));
    };
    leitor.onerror = () => { this.arquivoLendo.set(false); this.erros.update((e) => ({ ...e, arquivoReferencia: 'Não foi possível ler o arquivo selecionado.' })); };
    leitor.readAsDataURL(arquivo);
  }

  // ----------------------------------------------------------------- calendário
  private inicioDoMes(d: Date): Date { return new Date(d.getFullYear(), d.getMonth(), 1); }

  private ajustarMes(): void {
    const primeiro = this.inicioDoMes(this.pedidos.prazoMinimo());
    if (this.mes() < primeiro) this.mes.set(primeiro);
    void this.carregarDisponibilidadeMes();
  }

  readonly tituloMes = computed(() =>
    new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(this.mes()),
  );

  mesAnteriorBloqueado(): boolean {
    return this.mes() <= this.inicioDoMes(this.pedidos.prazoMinimo());
  }

  mudarMes(passo: number): void {
    const m = this.mes();
    this.mes.set(new Date(m.getFullYear(), m.getMonth() + passo, 1));
    void this.carregarDisponibilidadeMes();
  }

  private async carregarDisponibilidadeMes(): Promise<void> {
    const m = this.mes();
    const inicio = this.pedidos.chave(new Date(m.getFullYear(), m.getMonth(), 1));
    const fim = this.pedidos.chave(new Date(m.getFullYear(), m.getMonth() + 1, 0));
    try { await this.pedidos.carregarDisponibilidade(inicio, fim); }
    catch (erro) { this.mensagemEnvio.set(erro instanceof Error ? erro.message : 'Não foi possível carregar a disponibilidade.'); }
  }

  /** Quantidade de células vazias antes do dia 1 (semana começa na segunda). */
  deslocamento(): number[] {
    return Array.from({ length: (this.mes().getDay() + 6) % 7 });
  }

  celulas(): CelulaCalendario[] {
    const m = this.mes();
    const total = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    return Array.from({ length: total }, (_, i) => {
      const chave = this.pedidos.chave(new Date(m.getFullYear(), m.getMonth(), i + 1));
      return {
        dia: i + 1,
        chave,
        disponivel: this.pedidos.disponivel(chave),
        lotado: this.pedidos.lotado(chave),
        selecionado: this.pedidos.rascunho.dataDesejada === chave,
      };
    });
  }

  escolherDia(c: CelulaCalendario): void {
    if (!c.disponivel) return;
    this.pedidos.rascunho.dataDesejada = c.chave;
    this.definirErro('dataDesejada', '');
  }

  /** Linhas do resumo da etapa de revisão, cada uma com a etapa para onde "Editar" volta. */
  linhasRevisao(): { rotulo: string; valor: string; etapa: number }[] {
    const r = this.pedidos.rascunho;
    const data = this.dataSelecionada();
    return [
      { rotulo: 'Tema', valor: r.tema, etapa: 1 },
      { rotulo: 'Nome ou frase', valor: r.nomeFrase, etapa: 1 },
      { rotulo: 'Paleta', valor: r.paleta, etapa: 1 },
      { rotulo: 'Observações', valor: r.observacoes || 'Não informado', etapa: 1 },
      { rotulo: 'Referência', valor: this.resumoReferencia(), etapa: 2 },
      { rotulo: 'Data desejada', valor: data ? data.toLocaleDateString('pt-BR') : '', etapa: 3 },
      { rotulo: 'Seu nome', valor: r.cliente, etapa: 4 },
      { rotulo: 'Telefone informado', valor: r.telefone, etapa: 4 },
      { rotulo: 'E-mail para contato', valor: r.email, etapa: 4 },
    ];
  }

  private resumoReferencia(): string {
    const referencias = [this.pedidos.rascunho.linkReferencia.trim()];
    if (this.pedidos.rascunho.arquivoReferencia) referencias.push(`Anexo incluído: ${this.pedidos.rascunho.nomeArquivoReferencia}`);
    return referencias.filter(Boolean).join(' · ') || 'Não informada';
  }

  dataSelecionada(): Date | null {
    return this.pedidos.lerDia(this.pedidos.rascunho.dataDesejada);
  }
}


