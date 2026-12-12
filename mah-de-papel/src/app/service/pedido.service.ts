import { Injectable, computed, signal } from '@angular/core';
import { ItemPedido, Pedido, RascunhoPedido, StatusPedido } from '../model/pedido.model';
import { Produto } from '../model/produto.model';

const rascunhoVazio = (): RascunhoPedido => ({
  tema: '', nomeFrase: '', paleta: '', observacoes: '', linkReferencia: '',
  dataDesejada: '', cliente: '', telefone: '', email: '',
});

/** Pedidos, rascunho da encomenda em andamento e agenda de entregas. Tudo em memória (sem HTTP). */
@Injectable({ providedIn: 'root' })
export class PedidoService {
  readonly capacidadeDiaria = 3;

  private readonly _pedidos = signal<Pedido[]>(this.pedidosDeExemplo());
  private readonly _bloqueios = signal<string[]>([]);

  readonly pedidos = this._pedidos.asReadonly();
  readonly bloqueios = this._bloqueios.asReadonly();

  // ----- Rascunho da encomenda (compartilhado entre Galeria/Início e Fazer Encomenda) -----
  readonly etapa = signal(0);
  readonly itens = signal<ItemPedido[]>([]);
  /** Objeto simples, ligado diretamente aos campos do formulário via ngModel. */
  rascunho: RascunhoPedido = rascunhoVazio();
  readonly total = computed(() => this.itens().reduce((soma, i) => soma + i.preco * i.quantidade, 0));

  // ---------------------------------------------------------------- datas
  chave(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  lerDia(chave: string): Date | null {
    return /^\d{4}-\d{2}-\d{2}$/.test(chave || '')
      ? new Date(Number(chave.slice(0, 4)), Number(chave.slice(5, 7)) - 1, Number(chave.slice(8, 10)))
      : null;
  }

  diaUtil(d: Date | null): boolean {
    return !!d && d.getDay() !== 0 && d.getDay() !== 6;
  }

  /** Primeira data possível: maior prazo (em dias úteis) entre os produtos escolhidos. */
  prazoMinimo(itens: ItemPedido[] = this.itens()): Date {
    const dias = Math.max(1, ...itens.map((i) => Number(i.prazo.match(/\d+/g)?.at(-1)) || 1));
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    let restante = dias;
    while (restante > 0) {
      d.setDate(d.getDate() + 1);
      if (this.diaUtil(d)) restante--;
    }
    return d;
  }

  proximoDiaUtil(diasUteis: number): string {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    let restante = diasUteis;
    while (restante > 0) {
      d.setDate(d.getDate() + 1);
      if (this.diaUtil(d)) restante--;
    }
    return this.chave(d);
  }

  // ------------------------------------------------------------ agenda
  contagemDia(chave: string): number {
    return this._pedidos().filter((p) => p.dataDesejada === chave).length;
  }

  lotado(chave: string): boolean { return this.contagemDia(chave) >= this.capacidadeDiaria; }
  bloqueado(chave: string): boolean { return this._bloqueios().includes(chave); }

  /** Vale para o cliente: dia útil, depois do prazo mínimo, sem lotação e sem bloqueio. */
  disponivel(chave: string): boolean {
    const d = this.lerDia(chave);
    return !!d && this.chave(d) === chave && this.diaUtil(d) && d >= this.prazoMinimo()
      && !this.lotado(chave) && !this.bloqueado(chave);
  }

  alternarBloqueio(chave: string): boolean {
    const jaBloqueado = this.bloqueado(chave);
    this._bloqueios.update((l) => (jaBloqueado ? l.filter((c) => c !== chave) : [...l, chave]));
    return !jaBloqueado;
  }

  // --------------------------------------------------- rascunho / itens
  adicionarProduto(p: Produto): void {
    if (!this.itens().some((i) => i.produtoId === p.id)) {
      this.itens.update((l) => [...l, { produtoId: p.id, nome: p.nome, quantidade: 1, preco: p.preco, prazo: p.prazo }]);
    }
    this.revalidarData();
  }

  alternarProduto(p: Produto): void {
    if (this.itens().some((i) => i.produtoId === p.id)) {
      this.removerItem(this.itens().findIndex((i) => i.produtoId === p.id));
    } else {
      this.adicionarProduto(p);
    }
  }

  removerItem(indice: number): void {
    this.itens.update((l) => l.filter((_, i) => i !== indice));
    this.rascunho.dataDesejada = '';
    if (!this.itens().length) this.etapa.set(0);
  }

  removerProdutoPorId(id: number): void {
    this.itens.update((l) => l.filter((i) => i.produtoId !== id));
    this.revalidarData();
  }

  alterarQuantidade(indice: number, valor: number): void {
    const q = Math.max(1, Math.min(999, Math.floor(Number(valor)) || 1));
    this.itens.update((l) => l.map((i, n) => (n === indice ? { ...i, quantidade: q } : i)));
  }

  private revalidarData(): void {
    if (this.rascunho.dataDesejada && !this.disponivel(this.rascunho.dataDesejada)) this.rascunho.dataDesejada = '';
  }

  limparRascunho(): void {
    this.rascunho = rascunhoVazio();
    this.itens.set([]);
    this.etapa.set(0);
  }

  // ------------------------------------------------------------- pedidos
  gerarCodigo(): string {
    const hex = Array.from({ length: 10 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
    return 'MAH-' + hex.toUpperCase();
  }

  criarPedido(): Pedido {
    const pedido: Pedido = {
      ...this.rascunho,
      id: Math.max(0, ...this._pedidos().map((p) => p.id)) + 1,
      codigo: this.gerarCodigo(),
      itens: this.itens().map((i) => ({ ...i })),
      valor: this.total(),
      criadoEm: new Date().toISOString(),
      status: 'Novo',
    };
    this._pedidos.update((l) => [pedido, ...l]);
    return pedido;
  }

  consultar(codigo: string, telefone: string): Pedido | undefined {
    const c = codigo.trim().toUpperCase();
    const t = telefone.replace(/\D/g, '');
    return this._pedidos().find((p) => p.codigo.toUpperCase() === c && p.telefone.replace(/\D/g, '') === t);
  }

  atualizarStatus(id: number, status: StatusPedido): void {
    this._pedidos.update((l) => l.map((p) => (p.id === id ? { ...p, status } : p)));
  }

  /** Descrição curta dos itens, ex.: "Caneca personalizada (qtd. 2)". */
  resumoItens(p: Pedido): string {
    return p.itens.map((i) => `${i.nome} (qtd. ${i.quantidade})`).join(' | ');
  }

  // ------------------------------------------------------ dados de exemplo
  private pedidosDeExemplo(): Pedido[] {
    const agora = Date.now();
    const dia = 86_400_000;
    const diaCheio = this.proximoDiaUtil(25);
    const base = (o: Partial<Pedido> & Pick<Pedido, 'id' | 'codigo' | 'cliente' | 'telefone' | 'email' | 'itens' | 'dataDesejada'>): Pedido => ({
      tema: '', nomeFrase: '', paleta: '', observacoes: '', linkReferencia: '',
      valor: o.itens.reduce((s, i) => s + i.preco * i.quantidade, 0),
      criadoEm: new Date(agora - 3 * dia).toISOString(), status: 'Novo', ...o,
    });
    const caneca: ItemPedido = { produtoId: 2, nome: 'Caneca personalizada', quantidade: 2, preco: 45.9, prazo: '7 a 12 dias úteis' };
    const caderno: ItemPedido = { produtoId: 3, nome: 'Caderno personalizado', quantidade: 1, preco: 59.9, prazo: '10 a 15 dias úteis' };
    const adesivo: ItemPedido = { produtoId: 4, nome: 'Adesivos personalizados', quantidade: 3, preco: 29.9, prazo: '7 a 12 dias úteis' };
    const cartao: ItemPedido = { produtoId: 1, nome: 'Cartão de visita', quantidade: 1, preco: 39.9, prazo: '10 a 20 dias úteis' };
    return [
      base({ id: 1, codigo: 'MAH-DEMO0001', cliente: 'Ana Souza', telefone: '(71) 98888-7777', email: 'ana@exemplo.com',
        itens: [caneca], dataDesejada: this.proximoDiaUtil(14), status: 'Em Produção', tema: 'Flores do campo',
        nomeFrase: 'Para a Ana, com carinho', paleta: 'azul e rosa', criadoEm: new Date(agora - 5 * dia).toISOString() }),
      base({ id: 2, codigo: 'MAH-DEMO0002', cliente: 'Bruno Lima', telefone: '(71) 97777-6666', email: 'bruno@exemplo.com',
        itens: [caderno, adesivo], dataDesejada: this.proximoDiaUtil(18), status: 'Aguardando Pagamento', tema: 'Viagem' }),
      base({ id: 3, codigo: 'MAH-DEMO0003', cliente: 'Carla Mendes', telefone: '(71) 96666-5555', email: 'carla@exemplo.com',
        itens: [cartao], dataDesejada: diaCheio, status: 'Novo', criadoEm: new Date(agora - 1 * dia).toISOString() }),
      base({ id: 4, codigo: 'MAH-DEMO0004', cliente: 'Davi Alves', telefone: '(71) 95555-4444', email: 'davi@exemplo.com',
        itens: [adesivo], dataDesejada: diaCheio, status: 'Aguardando Aprovação' }),
      base({ id: 5, codigo: 'MAH-DEMO0005', cliente: 'Elisa Rocha', telefone: '(71) 94444-3333', email: 'elisa@exemplo.com',
        itens: [caneca, cartao], dataDesejada: diaCheio, status: 'Finalizado', criadoEm: new Date(agora - 12 * dia).toISOString() }),
    ];
  }
}
