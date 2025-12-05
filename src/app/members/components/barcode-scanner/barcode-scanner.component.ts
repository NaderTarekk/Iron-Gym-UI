// barcode-scanner.component.ts
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-barcode-scanner',
  standalone: false,
  templateUrl: './barcode-scanner.component.html',
  styleUrl: './barcode-scanner.component.scss'
})
export class BarcodeScannerComponent implements OnInit, OnDestroy {
  barcodeInput: string = '';
  isScanning: boolean = false;
  recentScans: string[] = [];
  scanAnimation: boolean = false;
  
  // 🔥 جديد - اختيار نوع الإدخال
  inputMode: 'choose' | 'scanner' | 'manual' = 'choose';

  private scanTimeout: any;
  private readonly SCAN_DELAY = 50; // milliseconds

  constructor(
    private router: Router,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    // Load recent scans from localStorage
    const saved = localStorage.getItem('recentScans');
    if (saved) {
      this.recentScans = JSON.parse(saved);
    }
  }

  ngOnDestroy(): void {
    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout);
    }
  }

  // 🔥 اختيار الوضع
  selectMode(mode: 'scanner' | 'manual'): void {
    this.inputMode = mode;
    this.barcodeInput = '';
    this.isScanning = false;
    this.scanAnimation = false;
    
    if (mode === 'scanner') {
      this.toastr.info('ضع الباركود أمام الماسح', 'وضع المسح');
    } else {
      this.toastr.info('أدخل الرقم يدوياً', 'الإدخال اليدوي');
    }
    
    // Focus on input
    setTimeout(() => {
      const inputElement = document.getElementById('barcodeInput') as HTMLInputElement;
      if (inputElement) {
        inputElement.focus();
      }
    }, 300);
  }

  // 🔥 الرجوع للاختيار
  backToChoice(): void {
    this.inputMode = 'choose';
    this.clearInput();
  }

  onBarcodeInput(event: any): void {
    if (this.inputMode === 'scanner') {
      // Scanner mode - auto detect
      this.isScanning = true;
      
      if (this.scanTimeout) {
        clearTimeout(this.scanTimeout);
      }

      this.scanTimeout = setTimeout(() => {
        if (this.barcodeInput.trim().length > 0) {
          this.processScan();
        } else {
          this.isScanning = false;
        }
      }, this.SCAN_DELAY);
    }
  }

  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && this.barcodeInput.trim()) {
      event.preventDefault();
      this.processScan();
    }
  }

  processScan(): void {
    const barcode = this.barcodeInput.trim();

    if (!barcode) {
      this.toastr.warning('يرجى إدخال رقم الباركود', 'تنبيه');
      this.isScanning = false;
      return;
    }

    // Validate - numbers only
    if (!/^\d+$/.test(barcode)) {
      this.toastr.error('الباركود يجب أن يحتوي على أرقام فقط', 'خطأ');
      this.clearInput();
      return;
    }

    // Add to recent scans
    if (!this.recentScans.includes(barcode)) {
      this.recentScans.unshift(barcode);
      if (this.recentScans.length > 5) {
        this.recentScans.pop();
      }
      // Save to localStorage
      localStorage.setItem('recentScans', JSON.stringify(this.recentScans));
    }

    // Success animation
    this.scanAnimation = true;
    this.isScanning = false;
    this.toastr.success(`تم مسح الباركود: ${barcode}`, 'نجح');

    // Navigate
    setTimeout(() => {
      this.router.navigate(['/member-details', barcode]);
    }, 800);
  }

  clearInput(): void {
    this.barcodeInput = '';
    this.isScanning = false;
    this.scanAnimation = false;

    const inputElement = document.getElementById('barcodeInput') as HTMLInputElement;
    if (inputElement) {
      inputElement.focus();
    }
  }

  scanFromHistory(barcode: string): void {
    this.barcodeInput = barcode;
    this.processScan();
  }

  clearHistory(): void {
    this.recentScans = [];
    localStorage.removeItem('recentScans');
    this.toastr.info('تم مسح السجل', 'تم');
  }

  manualScan(): void {
    this.processScan();
  }
}