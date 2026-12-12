import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CatalogoService } from '../../service/catalogo.service';
import { PedidoService } from '../../service/pedido.service';
import { AuthService } from '../../service/auth.service';
import { CLASSE_STATUS, Pedido, STATUS_PEDIDO, StatusPedido } from '../../model/pedido.model';
import { ArteProduto, Produto } from '../../model/produto.model';

type Aba = 'pedidos' | 'produtos' | 'clientes';
type ModoImagem = 'manter' | 'arquivo' | 'url' | 'catalogo';

interface FormProduto {
  nome: string;
  preco: number | null;
  prazo: string;
  descricao: string;
  imagem: string;
  alt: string;
  modoImagem: ModoImagem;
  urlImagem: string;
  imagemCatalogo: string;
}

interface Cliente { nome: string; telefone: string; email: string; pedidos: number; }

const ARTES: ArteProduto[] = ['caderno', 'planner', 'memorias', 'caneca', 'cartoes'];

@Component({
  selector: 'app-administracao',
  imports: [FormsModule, CurrencyPipe, DatePipe],
  templateUrl: './administracao.component.html',
  styleUrl: './administracao.component.css',
})
export class AdministracaoComponent {
  private readonly catalogo = inject(CatalogoService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly pedidosService = inject(PedidoService);

  readonly statusLista = STATUS_PEDIDO;
  readonly classeStatus = CLASSE_STATUS;
  readonly diasSemana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  readonly imagensDisponiveis = this.catalogo.imagensDisponiveis;

  readonly aba = signal<Aba>('pedidos');

  // ------------------------------------------------------------------ pedidos
  readonly filtroStatus = signal<'Todos' | StatusPedido>('Todos');
  readonly mensagemPedido = signal('');

  readonly pedidos = this.pedidosService.pedidos;
  readonly pedidosFiltrados = computed(() =>
    this.pedidos().filter((p) => this.filtroStatus() === 'Todos' || p.status === this.filtroStatus()),
  );
  readonly pendentes = computed(() => this.pedidos().filter((p) => p.status !== 'Finalizado').length);
  readonly concluidos = computed(() => this.pedidos().filter((p) => p.status === 'Finalizado').length);
  readonly totalProdutos = computed(() => this.catalogo.produtos().length);

  readonly gruposPorData = computed(() => {
    const mapa = new Map<string, Pedido[]>();
    this.pedidos().forEach((p) => mapa.set(p.dataDesejada, [...(mapa.get(p.dataDesejada) ?? []), p]));
    return [...mapa.entries()]
      .sort(([a], [b]) => (a || '9999').localeCompare(b || '9999'))
      .map(([chave, itens]) => ({ chave, itens, cheio: itens.length >= this.pedidosService.capacidadeDiaria }));
  });

  readonly clientes = computed<Cliente[]>(() => {
    const mapa = new Map<string, Cliente>();
    this.pedidos().forEach((p) => {
      const chave = p.telefone.replace(/\D/g, '') || p.email;
      const atual = mapa.get(chave);
      if (atual) atual.pedidos++;
      else mapa.set(chave, { nome: p.cliente, telefone: p.telefone, email: p.email, pedidos: 1 });
    });
    return [...mapa.values()];
  });

  mudarStatus(pedido: Pedido, status: StatusPedido): void {
    this.pedidosService.atualizarStatus(pedido.id, status);
    this.mensagemPedido.set(`Status de ${pedido.codigo} atualizado para "${status}".`);
  }

  aoMudarStatus(pedido: Pedido, evento: Event): void {
    this.mudarStatus(pedido, (evento.target as HTMLSelectElement).value as StatusPedido);
  }

  resumo(p: Pedido): string { return this.pedidosService.resumoItens(p); }
  dia(chave: string): Date | null { return this.pedidosService.lerDia(chave); }

  // ------------------------------------------------------- calendário admin
  readonly mesAdmin = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  readonly diaSelecionado = signal('');
  readonly mensagemCalendario = signal('');

  readonly tituloMes = computed(() =>
    new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(this.mesAdmin()),
  );

  mesAnteriorBloqueado(): boolean {
    const hoje = new Date();
    return this.mesAdmin() <= new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  }

  mudarMes(passo: number): void {
    const m = this.mesAdmin();
    this.mesAdmin.set(new Date(m.getFullYear(), m.getMonth() + passo, 1));
    this.diaSelecionado.set('');
  }

  deslocamento(): number[] { return Array.from({ length: (this.mesAdmin().getDay() + 6) % 7 }); }

  celulas() {
    const m = this.mesAdmin();
    const hoje = this.pedidosService.chave(new Date());
    const total = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    return Array.from({ length: total }, (_, i) => {
      const data = new Date(m.getFullYear(), m.getMonth(), i + 1);
      const chave = this.pedidosService.chave(data);
      const bloqueado = this.pedidosService.bloqueado(chave);
      const lotado = this.pedidosService.lotado(chave);
      return {
        dia: i + 1, chave, bloqueado, lotado,
        selecionado: this.diaSelecionado() === chave,
        desabilitado: !this.pedidosService.diaUtil(data) || chave < hoje,
        estado: bloqueado ? 'Bloqueada pelo administrador' : lotado ? 'Lotada' : 'Disponível',
      };
    });
  }

  selecionarDia(chave: string): void {
    this.diaSelecionado.set(chave);
    this.mensagemCalendario.set('');
  }

  contagem(chave: string): number { return this.pedidosService.contagemDia(chave); }
  estaBloqueado(chave: string): boolean { return this.pedidosService.bloqueado(chave); }

  alternarBloqueio(): void {
    const chave = this.diaSelecionado();
    if (!chave) return;
    const agoraBloqueado = this.pedidosService.alternarBloqueio(chave);
    this.mensagemCalendario.set(agoraBloqueado ? 'Data bloqueada para novas encomendas.' : 'Data liberada para novas encomendas.');
  }

  // --------------------------------------------------------------- produtos
  readonly formAberto = signal(false);
  readonly editandoId = signal<number | null>(null);
  readonly confirmandoExclusao = signal<number | null>(null);
  readonly mensagemProduto = signal('');
  readonly mensagemExclusao = signal('');
  readonly mensagemImagem = signal('');
  readonly imagemValida = signal(false);
  private readonly imagemOriginal = signal('');
  form: FormProduto = this.formVazio();

  readonly produtos = this.catalogo.produtos;

  private formVazio(): FormProduto {
    return { nome: '', preco: null, prazo: '', descricao: '', imagem: '', alt: '', modoImagem: 'catalogo', urlImagem: '', imagemCatalogo: '' };
  }

  novoProduto(): void {
    this.editandoId.set(null);
    this.imagemOriginal.set('');
    this.imagemValida.set(false);
    this.mensagemImagem.set('');
    this.form = this.formVazio();
    this.mensagemProduto.set('');
    this.formAberto.set(true);
  }

  editarProduto(p: Produto): void {
    this.editandoId.set(p.id);
    this.imagemOriginal.set(p.imagem);
    this.imagemValida.set(false);
    this.mensagemImagem.set('');
    this.form = { nome: p.nome, preco: p.preco, prazo: p.prazo, descricao: p.descricao, imagem: p.imagem, alt: p.alt, modoImagem: 'manter', urlImagem: '', imagemCatalogo: '' };
    this.mensagemProduto.set('');
    this.formAberto.set(true);
  }

  cancelarForm(): void {
    this.formAberto.set(false);
    this.editandoId.set(null);
    this.imagemOriginal.set('');
    this.mensagemImagem.set('');
  }

  selecionarModoImagem(modo: ModoImagem): void {
    this.form.modoImagem = modo;
    this.imagemValida.set(false);
    this.mensagemImagem.set('');
    this.form.urlImagem = '';
    this.form.imagemCatalogo = '';
    this.form.imagem = modo === 'manter' ? this.imagemOriginal() : '';
  }

  selecionarArquivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    if (!arquivo) return;

    this.form.imagem = '';
    this.imagemValida.set(false);
    if (!arquivo.type.startsWith('image/')) {
      this.mensagemImagem.set('Escolha um arquivo de imagem válido.');
      input.value = '';
      return;
    }

    const leitor = new FileReader();
    leitor.onload = () => {
      if (typeof leitor.result === 'string') {
        this.form.imagem = leitor.result;
        this.mensagemImagem.set('');
      } else {
        this.mensagemImagem.set('Não foi possível ler esse arquivo de imagem.');
      }
    };
    leitor.onerror = () => this.mensagemImagem.set('Não foi possível ler esse arquivo de imagem.');
    leitor.readAsDataURL(arquivo);
  }

  atualizarImagemUrl(url: string): void {
    this.form.urlImagem = url;
    this.form.imagem = '';
    this.imagemValida.set(false);
    this.mensagemImagem.set('');
    if (!url.trim()) return;

    try {
      if (new URL(url.trim()).protocol !== 'https:') throw new Error('HTTPS obrigatório');
      this.form.imagem = url.trim();
    } catch {
      this.mensagemImagem.set('Cole uma URL de imagem válida que comece com https://.');
    }
  }

  selecionarImagemCatalogo(src: string): void {
    this.form.imagemCatalogo = src;
    this.form.imagem = src;
    this.imagemValida.set(false);
    this.mensagemImagem.set('');
  }

  definirImagemValida(valida: boolean): void {
    this.imagemValida.set(valida);
    this.mensagemImagem.set(valida ? '' : 'A imagem não pôde ser carregada. Escolha outra imagem.');
  }

  sair(): void {
    this.auth.sair();
    this.router.navigate(['/inicio']);
  }

  salvarProduto(): void {
    const f = this.form;
    const id = this.editandoId();
    if (!f.imagem || !this.imagemValida()) {
      this.mensagemProduto.set('Escolha uma imagem válida e aguarde a prévia carregar antes de salvar.');
      return;
    }
    if (!f.nome.trim() || f.preco === null || f.preco < 0 || !f.prazo.trim() || !f.descricao.trim() || !f.alt.trim()) {
      this.mensagemProduto.set('Preencha todos os campos obrigatórios (*).');
      return;
    }
    if (this.catalogo.nomeJaExiste(f.nome, id ?? undefined)) {
      this.mensagemProduto.set('Já existe um produto com esse nome.');
      return;
    }
    const existente = id !== null ? this.catalogo.getProdutoPorId(id) : undefined;
    this.catalogo.salvarProduto({
      id: id ?? undefined,
      nome: f.nome.trim(),
      preco: Number(f.preco),
      prazo: f.prazo.trim(),
      descricao: f.descricao.trim(),
      imagem: f.imagem,
      alt: f.alt.trim(),
      arte: existente?.arte ?? ARTES[this.catalogo.getProdutos().length % ARTES.length],
    });
    this.mensagemProduto.set('');
    this.mensagemImagem.set('');
    this.formAberto.set(false);
    this.editandoId.set(null);
    this.imagemOriginal.set('');
    this.mensagemExclusao.set(`${f.nome.trim()} foi salvo na galeria nesta prévia.`);
  }

  pedirExclusao(id: number): void { this.confirmandoExclusao.set(id); this.mensagemExclusao.set(''); }
  cancelarExclusao(): void { this.confirmandoExclusao.set(null); }

  excluirProduto(p: Produto): void {
    this.catalogo.removerProduto(p.id);
    this.pedidosService.removerProdutoPorId(p.id);
    if (this.editandoId() === p.id) this.cancelarForm();
    this.confirmandoExclusao.set(null);
    this.mensagemExclusao.set(`${p.nome} foi excluído da galeria nesta prévia.`);
  }
}
