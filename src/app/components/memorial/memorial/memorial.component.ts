import { Component } from '@angular/core';
import { HeaderComponent } from "../../../shared/header/header.component";
import { FooterComponent } from "../../../shared/footer/footer.component";
import { Router } from '@angular/router';

import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthService } from '../../../core/interceptor/auth.service';
import { LoginComponent } from '../../login/login.component';

@Component({
  selector: 'app-memorial',
  imports: [HeaderComponent, FooterComponent],
  templateUrl: './memorial.component.html',
  styleUrl: './memorial.component.css'
})
export class MemorialComponent {

  constructor(
    private router: Router,
    private authService: AuthService,
    private modalService: NgbModal
  ){}

  async handleCreateMemorial() {
    if(this.authService.isLoggedIn()) {
      this.router.navigate(['/memorial-create']);
      return;
    }

    const modalRef = this.modalService.open(LoginComponent, {
      size: 'xl',
      backdrop: 'static', 
      keyboard: true
    })
    modalRef.componentInstance.isModal = true;
    try {
      const result = await modalRef.result;
      if (result === 'success' || this.authService.isLoggedIn()) {
        this.router.navigate(['memorial-create']);
      }

      if (result === 'forgot') {
        this.router.navigate(['/forgotpassword']);
      }
    } catch {

    }

  }

  goTo(url:string){
    this.router.navigate([`${url}`])
  }

}
