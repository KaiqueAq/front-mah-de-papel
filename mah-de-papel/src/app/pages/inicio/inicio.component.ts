import { CurrencyPipe } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogoService } from '../../service/catalogo.service';
import { PedidoService } from '../../service/pedido.service';
import { Produto } from '../../model/produto.model';
import { Projeto } from '../../model/projeto.model';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
})
export class InicioComponent implements OnInit, OnDestroy {
  private readonly catalogo = inject(CatalogoService);
  private readonly pedidos = inject(PedidoService);
  private readonly router = inject(Router);

  readonly chaveiro = 'assets/' + encodeURIComponent('Chaveiro decorativo na seção de depoimentos.png');

  readonly banners = this.catalogo.getBanners();
  readonly indiceBanner = signal(0);
  readonly banner = computed(() => this.banners[this.indiceBanner()]);
  readonly projetoAberto = signal<Projeto | null>(null);
  readonly indiceImagem = signal(0);

  private rotacaoBanner?: ReturnType<typeof setInterval>;

  readonly destaques = this.catalogo.destaques;
  readonly projetos = this.catalogo.getProjetos();

  ngOnInit(): void {
    this.rotacaoBanner = setInterval(() => this.proximoBanner(), 5000);
  }

  ngOnDestroy(): void {
    if (this.rotacaoBanner) clearInterval(this.rotacaoBanner);
  }

  proximoBanner(): void {
    this.indiceBanner.update((i) => (i + 1) % this.banners.length);
  }

  bannerAnterior(): void {
    this.indiceBanner.update((i) => (i - 1 + this.banners.length) % this.banners.length);
  }

  abrirProjeto(projeto: Projeto): void { this.indiceImagem.set(0); this.projetoAberto.set(projeto); }

  @HostListener('document:keydown.escape')
  fecharProjeto(): void { this.projetoAberto.set(null); }

  imagemAnterior(): void { this.moverImagem(-1); }
  imagemSeguinte(): void { this.moverImagem(1); }

  private moverImagem(passo: number): void {
    const total = this.projetoAberto()?.imagens.length ?? 0;
    if (total) this.indiceImagem.update((i) => (i + passo + total) % total);
  }

  personalizar(produto: Produto): void {
    this.pedidos.etapa.set(0);
    this.pedidos.adicionarProduto(produto);
    this.router.navigate(['/fazer-encomenda']);
  }

}
