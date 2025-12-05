import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class MainService {

  private apiUrl = 'https://iron-gym.runasp.net/api/Members';
  private apiUrl2 = 'https://iron-gym.runasp.net/api';
  constructor(private http: HttpClient) { }

  getDashboardStats() {
    return this.http.get(`${this.apiUrl}/dashboard-stats`);
  }

  getPaymentsReport(
    startDate?: string,
    endDate?: string,
    paymentMethod?: string,
    period?: string
  ): Observable<any> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);
    if (paymentMethod) params = params.set('paymentMethod', paymentMethod);
    if (period) params = params.set('period', period);

    return this.http.get(`${this.apiUrl2}/PaymentsReport`, { params });
  }

  // Export Report
  exportReport(startDate?: string, endDate?: string, paymentMethod?: string): Observable<any> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);
    if (paymentMethod) params = params.set('paymentMethod', paymentMethod);

    return this.http.get(`${this.apiUrl2}/PaymentsReport/export`, { params });
  }
}
