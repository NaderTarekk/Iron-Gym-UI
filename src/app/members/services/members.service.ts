// members/services/members.service.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { MemberResponse } from '../../models/Member';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class MembersService {
  private barcodeBuffer = '';
  private barcodeTimeout: any;
  private readonly BARCODE_TIMEOUT = 100;
  private apiUrl = 'https://iron-gym.runasp.net/api/Members';
  public barcodeScanned$ = new Subject<string>();

  constructor(private http: HttpClient, private router: Router) {
    this.initializeBarcodeListener();
  }

  // 🔥 Attendance APIs
  checkTodayAttendance(memberId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/check-today/${memberId}`);
  }

  recordAttendance(memberId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/record/${memberId}`, {});
  }

  getAttendanceHistory(memberId: number, days: number = 30): Observable<any> {
    return this.http.get(`${this.apiUrl}/history/${memberId}?days=${days}`);
  }

  getTodayAttendance(): Observable<any> {
    return this.http.get(`${this.apiUrl}/today`);
  }

  
  // إضافة method جديدة للتجديد
  renewMembership(memberId: number, renewData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/${memberId}/renew`, renewData);
  }
  // 🔥 Barcode Scanner
  private initializeBarcodeListener(): void {
    document.addEventListener('keypress', (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      if (event.key === 'Enter' && this.barcodeBuffer.length > 0) {
        this.processBarcodeAndNavigate(this.barcodeBuffer.trim());
        this.barcodeBuffer = '';
        clearTimeout(this.barcodeTimeout);
        return;
      }

      if (event.key.match(/[0-9]/)) {
        this.barcodeBuffer += event.key;
        clearTimeout(this.barcodeTimeout);
        this.barcodeTimeout = setTimeout(() => {
          this.barcodeBuffer = '';
        }, this.BARCODE_TIMEOUT);
      }
    });
  }

  private processBarcodeAndNavigate(barcode: string): void {
    console.log('Barcode scanned:', barcode);
    this.barcodeScanned$.next(barcode);
    this.router.navigate(['/member-details', barcode]);
  }

  scanBarcode(barcode: string): void {
    this.processBarcodeAndNavigate(barcode);
  }

  // 🔥 Members APIs
  getMembers(status?: string, search?: string, page: number = 1, pageSize: number = 10): Observable<any> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    if (status) {
      params = params.set('status', status);
    }

    if (search) {
      params = params.set('search', search);
    }

    return this.http.get<any>(this.apiUrl, { params });
  }

  getMember(id: number): Observable<MemberResponse> {
    return this.http.get<MemberResponse>(`${this.apiUrl}/${id}`);
  }

  createMember(formData: FormData): Observable<any> {
    return this.http.post<any>(this.apiUrl, formData);
  }

  updateMember(id: number, formData: FormData): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, formData);
  }

  deleteMember(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  getDashboardStats(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/dashboard-stats`);
  }

  getExpiredSubscriptions(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/expired-subscriptions`);
  }

  getRecentMembers(count: number = 5): Observable<any[]> {
    const params = new HttpParams().set('count', count.toString());
    return this.http.get<any[]>(`${this.apiUrl}/recent-members`, { params });
  }

  getRevenueByMonth(year?: number): Observable<any> {
    let params = new HttpParams();
    if (year) {
      params = params.set('year', year.toString());
    }
    return this.http.get<any>(`${this.apiUrl}/revenue-by-month`, { params });
  }

  getPackageDistribution(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/package-distribution`);
  }

  getGenderDistribution(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/gender-distribution`);
  }
}