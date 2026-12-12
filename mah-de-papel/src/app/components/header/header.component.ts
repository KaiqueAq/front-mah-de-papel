import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface ItemMenu { rotulo: string; rota: string; }

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  readonly logo = 'assets/' + encodeURIComponent('Logo do cabeçalho.png');
  readonly menuAberto = signal(false);

  readonly itens: ItemMenu[] = [
    { rotulo: 'Início', rota: '/inicio' },
    { rotulo: 'Galeria', rota: '/galeria' },
    { rotulo: 'Fazer Encomenda', rota: '/fazer-encomenda' },
    { rotulo: 'Acompanhar Pedido', rota: '/acompanhar-pedido' },
    { rotulo: 'Administração', rota: '/administracao' },
  ];

  alternarMenu(): void { this.menuAberto.update((v) => !v); }
  fecharMenu(): void { this.menuAberto.set(false); }
}
