import { Injectable, computed, signal } from '@angular/core';
import { ItemPedido, Pedido, RascunhoPedido, StatusPedido } from '../model/pedido.model';
import { Produto } from '../model/produto.model';
import { api } from './api';

const rascunhoVazio = (): RascunhoPedido => ({ tema: '', nomeFrase: '', paleta: '', observacoes: '', linkReferencia: '', nomeArquivoReferencia: '', arquivoReferencia: '', dataDesejada: '', cliente: '', telefone: '', email: '' });
interface Disponibilidade { data: string; disponivel: boolean; bloqueada: boolean; contagemPedidos: number; capacidadeMaxima: number; prazoMinimo: string; }

@Injectable({ providedIn: 'root' })
export class PedidoService {
  readonly capacidadeDiaria = 3;
  private readonly _pedidos = signal<Pedido[]>([]);
  private readonly _bloqueios = signal<string[]>([]);
  private readonly disponibilidade = signal<Record<string, Disponibilidade>>({});
  readonly pedidos = this._pedidos.asReadonly();
  readonly bloqueios = this._bloqueios.asReadonly();
  readonly etapa = signal(0);
  readonly itens = signal<ItemPedido[]>([]);
  rascunho: RascunhoPedido = rascunhoVazio();
  readonly total = computed(() => this.itens().reduce((soma, i) => soma + i.preco * i.quantidade, 0));

  chave(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  lerDia(chave: string): Date | null { return /^\d{4}-\d{2}-\d{2}$/.test(chave || '') ? new Date(Number(chave.slice(0, 4)), Number(chave.slice(5, 7)) - 1, Number(chave.slice(8, 10))) : null; }
  diaUtil(d: Date | null): boolean { return !!d && d.getDay() !== 0 && d.getDay() !== 6; }

  prazoMinimo(itens: ItemPedido[] = this.itens()): Date {
    const dias = Math.max(1, itens.reduce((total, item) => total + (Number(item.prazo.match(/\d+/g)?.at(-1)) || 1), 0));
    const d = new Date(); d.setHours(12, 0, 0, 0);
    let restante = dias;
    while (restante > 0) { d.setDate(d.getDate() + 1); if (this.diaUtil(d)) restante--; }
    return d;
  }
  proximoDiaUtil(diasUteis: number): string {
    const d = new Date(); d.setHours(12, 0, 0, 0); let restante = diasUteis;
    while (restante > 0) { d.setDate(d.getDate() + 1); if (this.diaUtil(d)) restante--; }
    return this.chave(d);
  }
  contagemDia(chave: string): number { return this.disponibilidade()[chave]?.contagemPedidos ?? this._pedidos().filter((p) => p.dataDesejada === chave).length; }
  lotado(chave: string): boolean { return this.contagemDia(chave) >= (this.disponibilidade()[chave]?.capacidadeMaxima ?? this.capacidadeDiaria); }
  bloqueado(chave: string): boolean { return this._bloqueios().includes(chave) || !!this.disponibilidade()[chave]?.bloqueada; }
  disponivel(chave: string): boolean { return this.disponibilidade()[chave]?.disponivel ?? false; }

  async carregarDisponibilidade(inicio: string, fim: string): Promise<void> {
    const ids = this.itens().map((item) => item.produtoId);
    const query = new URLSearchParams({ inicio, fim });
    ids.forEach((id) => query.append('produtoIds', String(id)));
    const dias = await api<Disponibilidade[]>(`/agenda/disponibilidade?${query.toString()}`);
    this.disponibilidade.update((atual) => ({ ...atual, ...Object.fromEntries(dias.map((d) => [d.data, d])) }));
  }
  async carregarPedidos(): Promise<void> { this._pedidos.set(await api<Pedido[]>('/pedidos')); }
  async carregarBloqueios(inicio: string, fim: string): Promise<void> {
    const dias = await api<string[]>(`/agenda/bloqueios?inicio=${inicio}&fim=${fim}`);
    this._bloqueios.update((atual) => [...new Set([...atual.filter((d) => d < inicio || d > fim), ...dias])]);
  }
  async alternarBloqueio(chave: string): Promise<boolean> {
    const bloqueada = !this.bloqueado(chave);
    await api<void>(`/agenda/bloqueios/${chave}`, { method: 'PUT', body: JSON.stringify({ bloqueada }) });
    this._bloqueios.update((lista) => bloqueada ? [...new Set([...lista, chave])] : lista.filter((d) => d !== chave));
    return bloqueada;
  }

  adicionarProduto(p: Produto): void {
    if (!this.itens().some((i) => i.produtoId === p.id)) this.itens.update((lista) => [...lista, { produtoId: p.id, nome: p.nome, quantidade: 1, preco: p.preco, prazo: p.prazo }]);
    void this.refrescarDisponibilidade();
  }
  alternarProduto(p: Produto): void { if (this.itens().some((i) => i.produtoId === p.id)) this.removerProdutoPorId(p.id); else this.adicionarProduto(p); }
  removerItem(indice: number): void { this.itens.update((lista) => lista.filter((_, i) => i !== indice)); this.rascunho.dataDesejada = ''; if (!this.itens().length) this.etapa.set(0); void this.refrescarDisponibilidade(); }
  removerProdutoPorId(id: number): void { this.itens.update((lista) => lista.filter((i) => i.produtoId !== id)); this.rascunho.dataDesejada = ''; void this.refrescarDisponibilidade(); }
  alterarQuantidade(indice: number, valor: number): void { const q = Math.max(1, Math.min(999, Math.floor(Number(valor)) || 1)); this.itens.update((lista) => lista.map((i, n) => n === indice ? { ...i, quantidade: q } : i)); }
  private async refrescarDisponibilidade(): Promise<void> {
    const d = new Date(); const inicio = this.chave(new Date(d.getFullYear(), d.getMonth(), 1)); const fim = this.chave(new Date(d.getFullYear(), d.getMonth() + 4, 0));
    try { await this.carregarDisponibilidade(inicio, fim); } catch { /* erros aparecem na submissão quando a API é consultada */ }
  }
  limparRascunho(): void { this.rascunho = rascunhoVazio(); this.itens.set([]); this.etapa.set(0); }

  async criarPedido(): Promise<Pedido> {
    const r = this.rascunho;
    const criado = await api<Pedido>('/pedidos', { method: 'POST', body: JSON.stringify({
      cliente: r.cliente, telefone: r.telefone, email: r.email, tema: r.tema, nomeFrase: r.nomeFrase, paleta: r.paleta,
      observacoes: r.observacoes, linkReferencia: r.linkReferencia, nomeArquivoReferencia: r.nomeArquivoReferencia,
      arquivoReferencia: r.arquivoReferencia, dataDesejada: r.dataDesejada,
      itens: this.itens().map((item) => ({ produtoId: item.produtoId, quantidade: item.quantidade })),
    }) });
    this._pedidos.update((lista) => [criado, ...lista]);
    return criado;
  }
  async consultar(telefone: string): Promise<Pedido[]> {
    type Rastreamento = Omit<Pedido, 'id' | 'cliente' | 'telefone' | 'email' | 'tema' | 'nomeFrase' | 'paleta' | 'observacoes' | 'linkReferencia'>;
    const resposta = await api<Rastreamento[]>('/pedidos/rastreamento', {
      method: 'POST', body: JSON.stringify({ telefone: telefone.trim() }),
    });
    if (!Array.isArray(resposta) || resposta.length === 0 || resposta.some((p) => !p.codigo || !p.status || !Array.isArray(p.itens))) {
      throw new Error('O servidor não retornou pedidos para esse telefone. Confira o número usado na encomenda.');
    }
    return resposta.map((pedido) => ({
      ...rascunhoVazio(), ...pedido, id: 0, cliente: '', telefone: '', email: '', tema: '', nomeFrase: '', paleta: '', observacoes: '', linkReferencia: '',
    }));
  }
  async buscarReferencia(codigo: string): Promise<{ nomeArquivo: string; conteudo: string }> {
    const referencia = await api<{ nomeArquivo: string; conteudo: string }>(`/pedidos/${encodeURIComponent(codigo)}/referencia`);
    if (referencia.conteudo.startsWith('data:application/pdf;base64,')) {
      const base64 = referencia.conteudo.slice(referencia.conteudo.indexOf(',') + 1);
      const bytes = Uint8Array.from(atob(base64), (caractere) => caractere.charCodeAt(0));
      return { ...referencia, conteudo: URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })) };
    }
    return referencia;
  }
  async atualizarStatus(id: number, status: StatusPedido): Promise<Pedido> {
    const atualizado = await api<Pedido>(`/pedidos/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    this._pedidos.update((lista) => lista.map((p) => p.id === id ? atualizado : p));
    return atualizado;
  }
  resumoItens(p: Pedido): string { return p.itens.map((i) => `${i.nome} (qtd. ${i.quantidade})`).join(' | '); }
}
