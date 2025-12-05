import { Component, OnInit, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { MainService } from '../../services/main.service';
import { ToastrService } from 'ngx-toastr';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
// 🔥 استخدم declare بدلاً من import
interface Stats {
  totalMembers: number;
  monthlyRevenue: number;
  todayAttendance: number;
  expiredSubscriptions: number;
}

@Component({
  selector: 'app-main',
  standalone: false,
  templateUrl: './main.component.html',
  styleUrls: ['./main.component.scss']
})
export class MainComponent implements OnInit {
  // UI State
  isMobileMenuOpen = false;
  isSidebarHidden = true;
  isSmallScreen = false;
  showScrollTop = false;
  isLoading = false;
  isLoadingReport = false;

  // Stats
  stats: Stats = {
    totalMembers: 0,
    monthlyRevenue: 0,
    todayAttendance: 0,
    expiredSubscriptions: 0
  };

  // Payments Report Filters
  filterPeriod: string = 'month';
  startDate: string = '';
  endDate: string = '';
  filterPaymentMethod: string = '';

  // Report Data
  payments: any[] = [];
  summary: any = {
    totalAmount: 0,
    totalCount: 0,
    averageAmount: 0,
    period: 'month',
    startDate: null,
    endDate: null
  };
  paymentMethodBreakdown: any[] = [];
  packageBreakdown: any[] = [];
  dailyBreakdown: any[] = [];
  showReportSection = false;

  constructor(
    private router: Router,
    private service: MainService,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    if (!localStorage.getItem('iron-gym-token'))
      this.router.navigate(['/login'])
    this.checkScreenSize();
    this.setupScrollListener();
    this.loadDashboardStats();
    this.loadReport();
  }

  loadDashboardStats(): void {
    this.isLoading = true;
    this.service.getDashboardStats().subscribe({
      next: (response: any) => {
        this.stats = {
          totalMembers: response.totalMembers?.count || 0,
          monthlyRevenue: response.monthlyRevenue?.amount || 0,
          todayAttendance: response.todayAttendance?.count || 0,
          expiredSubscriptions: response.expiredSubscriptions?.count || 0
        };
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading dashboard stats:', error);
        this.toastr.error('حدث خطأ في تحميل الإحصائيات');
        this.isLoading = false;
        this.stats = { totalMembers: 0, monthlyRevenue: 0, todayAttendance: 0, expiredSubscriptions: 0 };
      }
    });
  }

  refreshStats(): void {
    this.loadDashboardStats();
    this.loadReport();
  }

  loadReport(): void {
    this.isLoadingReport = true;
    const params = {
      period: this.filterPeriod !== 'custom' ? this.filterPeriod : undefined,
      startDate: this.filterPeriod === 'custom' ? this.startDate : undefined,
      endDate: this.filterPeriod === 'custom' ? this.endDate : undefined,
      paymentMethod: this.filterPaymentMethod || undefined
    };

    this.service.getPaymentsReport(params.startDate, params.endDate, params.paymentMethod, params.period).subscribe({
      next: (response: any) => {
        this.summary = response.summary || { totalAmount: 0, totalCount: 0, averageAmount: 0, period: this.filterPeriod, startDate: null, endDate: null };
        this.payments = response.payments || [];
        this.paymentMethodBreakdown = response.paymentMethodBreakdown || [];
        this.packageBreakdown = response.packageBreakdown || [];
        this.dailyBreakdown = response.dailyBreakdown || [];
        this.showReportSection = true;
        this.isLoadingReport = false;
      },
      error: (error) => {
        console.error('Error loading report:', error);
        this.toastr.error('حدث خطأ في تحميل التقرير');
        this.isLoadingReport = false;
        this.showReportSection = false;
      }
    });
  }

  onFilterChange(): void {
    this.loadReport();
  }

  toggleReportSection(): void {
    this.showReportSection = !this.showReportSection;
    if (this.showReportSection && this.payments.length === 0) {
      this.loadReport();
    }
  }

  async printReport(): Promise<void> {
    try {
      this.toastr.info('جاري إنشاء ملف PDF...', 'يرجى الانتظار');

      const pdfMakeModule = await import('pdfmake/build/pdfmake');
      const pdfFontsModule = await import('pdfmake/build/vfs_fonts');

      let pdfMake: any = pdfMakeModule.default || pdfMakeModule;

      // إضافة فونت Amiri
      pdfMake.fonts = {
        Amiri: {
          normal: 'https://cdn.jsdelivr.net/npm/amiri-font@1/Amiri-Regular.ttf',
          bold: 'https://cdn.jsdelivr.net/npm/amiri-font@1/Amiri-Bold.ttf'
        }
      };

      const currentDate = new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long'
      });

      const tableBody = [
        [
          { text: 'المبلغ', fontSize: 11, bold: true, fillColor: '#f3f4f6', color: '#374151', alignment: 'center' },
          { text: 'التاريخ', fontSize: 11, bold: true, fillColor: '#f3f4f6', color: '#374151', alignment: 'center' },
          { text: 'الباقة', fontSize: 11, bold: true, fillColor: '#f3f4f6', color: '#374151', alignment: 'center' },
          { text: 'الهاتف', fontSize: 11, bold: true, fillColor: '#f3f4f6', color: '#374151', alignment: 'center' },
          { text: 'العضو', fontSize: 11, bold: true, fillColor: '#f3f4f6', color: '#374151', alignment: 'center' }
        ],
        ...this.payments.map((payment, index) => [
          { text: `${payment.amount.toFixed(0)} ج.م`, fontSize: 10, bold: true, color: '#16a34a', alignment: 'center', fillColor: index % 2 === 0 ? '#f9fafb' : '#ffffff' },
          { text: new Date(payment.startDate).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }), alignment: 'center', fillColor: index % 2 === 0 ? '#f9fafb' : '#ffffff', fontSize: 9 },
          { text: payment.package, alignment: 'center', fillColor: index % 2 === 0 ? '#f9fafb' : '#ffffff', fontSize: 9 },
          { text: payment.phone, alignment: 'center', fillColor: index % 2 === 0 ? '#f9fafb' : '#ffffff', fontSize: 9 },
          { text: payment.name, alignment: 'center', fillColor: index % 2 === 0 ? '#f9fafb' : '#ffffff', fontSize: 10 }
        ]),
        [
          { text: `${this.summary.totalAmount.toFixed(2)} ج.م`, fontSize: 14, bold: true, color: '#15803d', alignment: 'center', fillColor: '#dcfce7', colSpan: 2 },
          {},
          { text: 'الإجمالي الكلي', fontSize: 12, bold: true, color: '#15803d', alignment: 'center', fillColor: '#dcfce7', colSpan: 3 },
          {},
          {}
        ]
      ];

      const paymentMethodsContent = this.paymentMethodBreakdown.map(method => {
        const colors = this.getMethodColorsPDF(method.paymentMethod);
        return {
          stack: [
            { text: this.getPaymentMethodLabelPlain(method.paymentMethod), fontSize: 9, margin: [0, 0, 0, 3], color: colors.text },
            { text: `${method.total.toFixed(0)} ج.م`, fontSize: 14, margin: [0, 0, 0, 2], color: colors.text, bold: true },
            { text: `${method.count} عملية`, fontSize: 8, color: colors.text }
          ],
          margin: [5, 5, 5, 5],
          alignment: 'center',
          fillColor: colors.bg
        };
      });

      const documentDefinition: any = {
        pageSize: 'A4',
        pageOrientation: 'portrait',
        pageMargins: [40, 80, 40, 60],
        header: {
          columns: [{
            stack: [
              { text: 'IRON GYM', fontSize: 24, bold: true, margin: [0, 15, 0, 5], alignment: 'center', color: '#ffffff', font: 'Helvetica' },
              { text: 'تقرير المدفوعات', fontSize: 16, margin: [0, 5, 0, 5], alignment: 'center', color: '#ffffff' },
              { text: currentDate, fontSize: 10, margin: [0, 5, 0, 15], alignment: 'center', color: '#ffffff' }
            ],
            fillColor: '#22c55e',
            margin: [0, 0, 0, 0]
          }],
          margin: [0, 0, 0, 20]
        },
        footer: (currentPage: number, pageCount: number) => {
          return {
            columns: [
              { text: 'IRON GYM - نظام إدارة الجيم', alignment: 'center', fontSize: 9, color: '#6b7280' }
            ],
            margin: [40, 10, 40, 0]
          };
        },
        content: [
          { text: 'الملخص المالي', fontSize: 14, bold: true, color: '#1f2937', margin: [0, 10, 0, 10] },
          {
            columns: [
              {
                stack: [
                  { text: 'إجمالي المدفوعات', fontSize: 10, margin: [0, 0, 0, 5], color: '#16a34a' },
                  { text: `${this.summary.totalAmount.toFixed(2)} ج.م`, fontSize: 16, color: '#15803d', bold: true }
                ],
                fillColor: '#dcfce7',
                margin: [5, 10, 5, 10],
                alignment: 'center'
              },
              {
                stack: [
                  { text: 'عدد المدفوعات', fontSize: 10, margin: [0, 0, 0, 5], color: '#2563eb' },
                  { text: `${this.summary.totalCount}`, fontSize: 16, color: '#1d4ed8', bold: true }
                ],
                fillColor: '#dbeafe',
                margin: [5, 10, 5, 10],
                alignment: 'center'
              },
              {
                stack: [
                  { text: 'متوسط الدفعة', fontSize: 10, margin: [0, 0, 0, 5], color: '#9333ea' },
                  { text: `${this.summary.averageAmount.toFixed(2)} ج.م`, fontSize: 16, color: '#7e22ce', bold: true }
                ],
                fillColor: '#f3e8ff',
                margin: [5, 10, 5, 10],
                alignment: 'center'
              }
            ],
            columnGap: 10,
            margin: [0, 0, 0, 20]
          },
          ...(this.paymentMethodBreakdown.length > 0 ? [
            { text: 'التوزيع حسب طريقة الدفع', fontSize: 14, bold: true, color: '#1f2937', margin: [0, 10, 0, 10] },
            { columns: paymentMethodsContent, columnGap: 10, margin: [0, 0, 0, 20] }
          ] : []),
          {
            text: 'تفاصيل المدفوعات',
            fontSize: 14,
            bold: true,
            color: '#1f2937',
            margin: [0, 10, 0, 10],
            pageBreak: this.payments.length > 10 ? 'before' : undefined
          },
          {
            table: {
              headerRows: 1,
              widths: ['20%', '20%', '20%', '20%', '20%'],
              body: tableBody
            },
            layout: {
              hLineWidth: (i: number) => (i === 0 || i === 1 || i === tableBody.length) ? 1 : 0.5,
              vLineWidth: () => 0.5,
              hLineColor: (i: number) => (i === 0 || i === 1) ? '#22c55e' : '#e5e7eb',
              vLineColor: () => '#e5e7eb',
              paddingLeft: () => 8,
              paddingRight: () => 8,
              paddingTop: () => 6,
              paddingBottom: () => 6
            }
          }
        ],
        defaultStyle: {
          font: 'Amiri',  // 🔥 استخدم Amiri للعربي
          fontSize: 11,
          alignment: 'right',
          lineHeight: 1.3
        }
      };

      const fileName = `تقرير-المدفوعات-${new Date().getTime()}.pdf`;
      pdfMake.createPdf(documentDefinition).download(fileName);

      this.toastr.success('تم إنشاء ملف PDF بنجاح!', 'نجح');
    } catch (error) {
      console.error('Error generating PDF:', error);
      this.toastr.error('حدث خطأ أثناء إنشاء ملف PDF', 'خطأ');
    }
  }

  // 🔥 Function جديدة بدون emoji
  private getPaymentMethodLabelPlain(method: string): string {
    const labels: any = {
      'cash': 'كاش',
      'card': 'فيزا/ماستركارد',
      'vodafone': 'فودافون كاش',
      'instapay': 'إنستاباي'
    };
    return labels[method] || method;
  }

  exportToExcel(): void {
    this.service.exportReport(this.startDate, this.endDate, this.filterPaymentMethod).subscribe({
      next: (data) => {
        const csvData = this.convertToCSV(data);
        const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `payments-report-${new Date().getTime()}.csv`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.toastr.success('تم تصدير التقرير بنجاح');
      },
      error: (error) => {
        console.error('Error exporting report:', error);
        this.toastr.error('حدث خطأ أثناء تصدير التقرير');
      }
    });
  }

  private convertToCSV(data: any[]): string {
    if (!data || data.length === 0) return '';
    const headers = ['الاسم', 'الهاتف', 'الباقة', 'التاريخ', 'المبلغ', 'طريقة الدفع'];
    const csvRows = [];
    csvRows.push(headers.join(','));
    data.forEach(item => {
      const row = [item.name, item.phone, item.package, this.formatDate(item.startDate), item.amount, this.getPaymentMethodLabel(item.paymentMethod)];
      csvRows.push(row.join(','));
    });
    csvRows.push('');
    csvRows.push(`الإجمالي,,,,,${this.summary.totalAmount}`);
    return csvRows.join('\n');
  }

  getPeriodLabel(): string {
    const labels: any = { 'today': 'اليوم', 'month': 'الشهر الحالي', 'year': 'السنة الحالية', 'custom': 'فترة مخصصة' };
    return labels[this.filterPeriod] || 'الشهر الحالي';
  }

  getPaymentMethodLabel(method: string): string {
    const labels: any = { 'cash': '💵 كاش', 'card': '💳 فيزا/ماستركارد', 'vodafone': '📱 فودافون كاش', 'instapay': '⚡ إنستاباي' };
    return labels[method] || method;
  }

  getPaymentMethodClass(method: string): string {
    const classes: any = { 'cash': 'bg-green-100 text-green-700 border-green-300', 'card': 'bg-blue-100 text-blue-700 border-blue-300', 'vodafone': 'bg-red-100 text-red-700 border-red-300', 'instapay': 'bg-purple-100 text-purple-700 border-purple-300' };
    return classes[method] || 'bg-gray-100 text-gray-700 border-gray-300';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '--';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch { return dateStr; }
  }

  private getMethodColorsPDF(method: string): any {
    const colors: any = {
      'cash': { bg: '#dcfce7', border: '#22c55e', text: '#16a34a' },
      'card': { bg: '#dbeafe', border: '#3b82f6', text: '#2563eb' },
      'vodafone': { bg: '#fee2e2', border: '#ef4444', text: '#dc2626' },
      'instapay': { bg: '#f3e8ff', border: '#a855f7', text: '#9333ea' }
    };
    return colors[method] || colors['cash'];
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: any): void { this.checkScreenSize(); }

  private checkScreenSize(): void {
    this.isSmallScreen = window.innerWidth < 768;
    if (!this.isSmallScreen) { this.isSidebarHidden = false; }
  }

  toggleMobileMenu(): void { this.isMobileMenuOpen = !this.isMobileMenuOpen; }
  closeMobileMenu(): void { this.isMobileMenuOpen = false; }
  toggleSidebar(): void { this.isSidebarHidden = !this.isSidebarHidden; }
  closeSidebar(): void { if (this.isSmallScreen) { this.isSidebarHidden = true; } }

  @HostListener('window:scroll', ['$event'])
  onScroll(event: any): void { this.showScrollTop = window.pageYOffset > 300; }

  private setupScrollListener(): void { this.showScrollTop = window.pageYOffset > 300; }
  scrollToTop(): void { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  addNewMember(): void { this.router.navigate(['/add-member']); }
  recordAttendance(): void { this.router.navigate(['/attendance']); }
  viewMembers(): void { this.router.navigate(['/members']); }
  viewReports(): void { this.router.navigate(['/payments-report']); }
}