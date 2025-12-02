import { Routes } from '@angular/router';
import { HomeComponent } from './components/home/home.component';
import { LoginComponent } from './components/login/login.component';
import { CleaningComponent } from './components/cleaning/cleaning/cleaning.component';
import { EstimateComponent } from './components/cleaning/estimate/estimate.component';
import { FlowersComponent } from './components/cleaning/flowers/flowers.component';
import { SummaryComponent } from './components/cleaning/summary/summary.component';
import { MemorialComponent } from './components/memorial/memorial/memorial.component';
import { JourneyComponent } from './components/memorial/journey/journey.component';
import { CreateComponent } from './components/memorial/create/create.component';
import { SummaryComponent as MemorialSummaryComponent } from './components/memorial/summary/summary.component';
import { ProfileComponent } from './components/profile/profile.component';
import { SuccessComponent } from './shared/success/success.component';
import { FailureComponent } from './shared/failure/failure.component';
import { DisplayComponent } from './components/memorial/display/display.component';
import { ForgotpasswordComponent } from './components/forgotpassword/forgotpassword.component';
import { ResetpasswordComponent } from './components/resetpassword/resetpassword.component';
import { authGuard } from './core/guard/auth.guard';
import { ContactComponent } from './components/contact/contact.component';
import { PrivacypolicyComponent } from './shared/privacypolicy/privacypolicy.component';
import { TermsAndConditionsComponent } from './shared/terms-and-conditions/terms-and-conditions.component';
import { PaymentComponent } from './components/memorial/payment/payment.component';


export const routes: Routes = [
    { path: '', redirectTo: 'home', pathMatch: 'full' },
    { path: 'home', component: HomeComponent },
    { path: 'login', component: LoginComponent },
    { path: 'cleaning', component: CleaningComponent },
    { path: 'cleaningestimate', component: EstimateComponent },
    { path: 'flowers', component: FlowersComponent },
    { path: 'cleaningsummary', component: SummaryComponent },
    { path: 'memorial', component: MemorialComponent },
    { path: 'memorial-about', component: JourneyComponent },
    { path: 'memorial-create', component: CreateComponent },
    { path: 'memorial-create/:slug', component: CreateComponent },
    { path: 'memorial-summary', component: MemorialSummaryComponent },
    { path: 'payment', component: PaymentComponent },
    { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
    {
      path: "memorial-success",
      loadComponent: () =>
        import('./components/memorial/memorial-success/memorial-success.component')
         .then(m => m.MemorialSuccessComponent)
    },
    { path: 'success', component: SuccessComponent },
    { path: 'failed', component: FailureComponent },
    { path: 'page/:id', component: DisplayComponent },
    { path:'memorial/:slug', 
      loadComponent: () => 
        import('./components/memorial/view/memorial-view/memorial-view.component')
          .then(m => m.MemorialViewComponent)
     },
     {
      path: 'memorial-edit/:slug',
      loadComponent: () =>
        import('./components/memorial/edit/edit.component')
          .then(c => c.EditMemorialComponent),
    },
    { path: 'forgotpassword', component: ForgotpasswordComponent },
    { path: 'resetpassword', component: ResetpasswordComponent },
    { path: 'contact', component: ContactComponent },
    { path: 'privacypolicy', component: PrivacypolicyComponent},
    { path: 'termsandconditions', component: TermsAndConditionsComponent },
    { path: '**', component: HomeComponent },
];
