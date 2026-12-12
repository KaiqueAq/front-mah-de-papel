import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CatalogoService } from '../../service/catalogo.service';
import { PedidoService } from '../../service/pedido.service';
import { Produto } from '../../model/produto.model';

@Component({
  selector: 'app-galeria',
  imports: [CurrencyPipe],
  templateUrl: './galeria.component.html',
  styleUrl: './galeria.component.css',
})
export class GaleriaComponent {
  private readonly catalogo = inject(CatalogoService);
  private readonly pedidos = inject(PedidoService);
  private readonly router = inject(Router);

  readonly gato = 'assets/' + encodeURIComponent('Ilustração do gato preto na introdução do catálogo.png');

  // ----- catálogo com filtros -----
  readonly filtro = signal('Todos');
  readonly filtros = computed(() => ['Todos', ...this.catalogo.produtos().map((p) => p.nome)]);
  readonly produtosFiltrados = computed(() =>
    this.catalogo.produtos().filter((p) => this.filtro() === 'Todos' || p.nome === this.filtro()),
  );

  filtrar(nome: string): void { this.filtro.set(nome); }

  personalizar(produto: Produto): void {
    this.pedidos.etapa.set(0);
    this.pedidos.adicionarProduto(produto);
    this.router.navigate(['/fazer-encomenda']);
  }

}
