import { Routes } from '@angular/router';
import { InicioComponent } from './pages/inicio/inicio.component';
import { GaleriaComponent } from './pages/galeria/galeria.component';
import { FazerEncomendaComponent } from './pages/fazer-encomenda/fazer-encomenda.component';
import { AcompanharPedidoComponent } from './pages/acompanhar-pedido/acompanhar-pedido.component';
import { AdministracaoComponent } from './pages/administracao/administracao.component';
import { LoginComponent } from './pages/login/login.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  { path: 'inicio', component: InicioComponent, title: 'Início · Mah de Papel' },
  { path: 'galeria', component: GaleriaComponent, title: 'Galeria · Mah de Papel' },
  { path: 'fazer-encomenda', component: FazerEncomendaComponent, title: 'Fazer Encomenda · Mah de Papel' },
  { path: 'acompanhar-pedido', component: AcompanharPedidoComponent, title: 'Acompanhar Pedido · Mah de Papel' },
  { path: 'administracao', pathMatch: 'full', component: LoginComponent, title: 'Administração · Mah de Papel' },
  { path: 'administracao/painel', component: AdministracaoComponent, canActivate: [authGuard], title: 'Painel administrativo · Mah de Papel' },
  { path: 'login', redirectTo: 'administracao', pathMatch: 'full' },
  { path: '**', redirectTo: 'inicio' },
];
