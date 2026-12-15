import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { IonicModule } from '@ionic/angular/lazy';

import { CabangPageRoutingModule } from './cabang-routing.module';

import { CabangPage } from './cabang.page';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    CabangPageRoutingModule
  ],
  declarations: [CabangPage]
})
export class CabangPageModule {}
