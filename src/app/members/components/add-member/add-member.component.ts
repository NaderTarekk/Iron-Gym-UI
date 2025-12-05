import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
// Install: npm install jspdf jsbarcode html2canvas
import jsPDF from 'jspdf';
import JsBarcode from 'jsbarcode';
import html2canvas from 'html2canvas';
import { MembersService } from '../../services/members.service';

@Component({
  selector: 'app-add-member',
  standalone: false,
  templateUrl: './add-member.component.html',
  styleUrls: ['./add-member.component.scss']
})
export class AddMemberComponent implements OnInit {

  currentStep: number = 1;
  totalSteps: number = 3;

  memberForm = {
    name: '',
    phone: '',
    email: '',
    birthDate: '',
    gender: '',
    address: '',
    weight: null as number | null,
    height: null as number | null,
    bodyFat: null as number | null,
    healthNotes: '',
    package: '',
    startDate: '',
    amount: 0 as number,
    paymentMethod: '',
    profileImage: null as File | null,
    profileImageUrl: ''
  };

  editingMember: any = null;
  memberId: any;
  showSuccessAnimation: boolean = false;
  isSubmitting: boolean = false;

  imagePreview: string | null = null;
  maxFileSize: number = 5 * 1024 * 1024;
  allowedTypes: string[] = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private location: Location,
    private toastr: ToastrService,
    private membersService: MembersService // استخدام Service
  ) { }

  ngOnInit(): void {
    if (!localStorage.getItem('iron-gym-token'))
        this.router.navigate(['/login'])
      
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.memberId = params['id'];
        this.loadMemberData(this.memberId);
      }
    });

    if (!this.memberForm.startDate) {
      const today = new Date().toISOString().split('T')[0];
      this.memberForm.startDate = today;
    }
  }

  onImageSelected(event: any): void {
    const file: File = event.target.files[0];

    if (file) {
      if (!this.allowedTypes.includes(file.type)) {
        this.toastr.error('نوع الملف غير مدعوم. يرجى اختيار صورة (JPG, PNG, GIF)');
        return;
      }

      if (file.size > this.maxFileSize) {
        this.toastr.error('حجم الصورة كبير جداً. الحد الأقصى 5MB');
        return;
      }

      this.memberForm.profileImage = file;

      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreview = e.target.result;
        this.memberForm.profileImageUrl = e.target.result;
      };
      reader.readAsDataURL(file);

      this.toastr.success('تم اختيار الصورة بنجاح');
    }
  }

  removeImage(): void {
    this.memberForm.profileImage = null;
    this.memberForm.profileImageUrl = '';
    this.imagePreview = null;

    const fileInput = document.getElementById('imageUpload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }

    this.toastr.info('تم حذف الصورة');
  }

  loadMemberData(id: number): void {
    this.membersService.getMember(id).subscribe({
      next: (member:any) => {
        this.editingMember = member;
        this.populateForm(member);
      },
      error: (error:any) => {
        console.error('Error loading member:', error);
        this.toastr.error('حدث خطأ في تحميل بيانات العضو');
      }
    });
  }

  populateForm(member: any): void {
    this.memberForm = {
      name: member.name || '',
      phone: member.phone || '',
      email: member.email || '',
      birthDate: member.birthDate || '',
      gender: member.gender || '',
      address: member.address || '',
      weight: member.weight || null,
      height: member.height || null,
      bodyFat: member.bodyFat || null,
      healthNotes: member.healthNotes || '',
      package: member.package || '',
      startDate: member.startDate || '',
      amount: member.amount || 0,
      paymentMethod: member.paymentMethod || '',
      profileImage: null,
      profileImageUrl: member.profileImageUrl || ''
    };

    if (member.profileImageUrl) {
      this.imagePreview = member.profileImageUrl;
    }
  }

  nextStep(): void {
    if (this.validateCurrentStep()) {
      if (this.currentStep < this.totalSteps) {
        this.currentStep++;
        this.scrollToTop();
      }
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.scrollToTop();
    }
  }

  validateCurrentStep(): boolean {
    switch (this.currentStep) {
      case 1: return this.validateStep1();
      case 2: return this.validateStep2();
      case 3: return this.validateStep3();
      default: return true;
    }
  }

  validateStep1(): boolean {
    if (!this.memberForm.name || !this.memberForm.name.trim()) {
      this.showError('يرجى إدخال اسم العضو');
      return false;
    }

    if (!this.memberForm.phone || !this.memberForm.phone.trim()) {
      this.showError('يرجى إدخال رقم الهاتف');
      return false;
    }

    const phoneRegex = /^01[0-2,5]{1}[0-9]{8}$/;
    if (!phoneRegex.test(this.memberForm.phone)) {
      this.showError('رقم الهاتف غير صحيح. يجب أن يبدأ بـ 010, 011, 012, أو 015');
      return false;
    }

    if (!this.memberForm.gender) {
      this.showError('يرجى اختيار النوع');
      return false;
    }

    return true;
  }

  validateStep2(): boolean {
    return true;
  }

  validateStep3(): boolean {
    if (!this.memberForm.package) {
      this.showError('يرجى اختيار نوع الباقة');
      return false;
    }

    if (!this.memberForm.startDate) {
      this.showError('يرجى إدخال تاريخ البداية');
      return false;
    }

    if (!this.memberForm.amount || this.memberForm.amount <= 0) {
      this.showError('يرجى إدخال المبلغ المدفوع');
      return false;
    }

    if (!this.memberForm.paymentMethod) {
      this.showError('يرجى اختيار طريقة الدفع');
      return false;
    }

    return true;
  }

  async onSubmitMember(): Promise<void> {
    if (!this.validateCurrentStep()) {
      return;
    }

    this.isSubmitting = true;

    try {
      const formData = new FormData();

      formData.append('name', this.memberForm.name);
      formData.append('phone', this.memberForm.phone);
      formData.append('email', this.memberForm.email || '');
      formData.append('gender', this.memberForm.gender);
      formData.append('address', this.memberForm.address || '');
      formData.append('package', this.memberForm.package);
      formData.append('startDate', this.memberForm.startDate);
      formData.append('paymentMethod', this.memberForm.paymentMethod);

      if (this.memberForm.weight) formData.append('weight', String(this.memberForm.weight));
      if (this.memberForm.height) formData.append('height', String(this.memberForm.height));
      if (this.memberForm.bodyFat) formData.append('bodyFat', String(this.memberForm.bodyFat));
      if (this.memberForm.amount) formData.append('amount', String(this.memberForm.amount));

      if (this.memberForm.birthDate) formData.append('birthDate', this.memberForm.birthDate);
      if (this.memberForm.healthNotes) formData.append('healthNotes', this.memberForm.healthNotes);

      if (this.memberForm.profileImage) {
        formData.append('profileImage', this.memberForm.profileImage);
      }

      if (this.editingMember) {
        await this.updateMember(formData);
      } else {
        await this.createMember(formData);
      }

    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * Create new member using Service
   */
  private async createMember(formData: FormData): Promise<void> {
    this.membersService.createMember(formData).subscribe({
      next: (response:any) => {
        console.log('Member created:', response);

        const memberData = {
          id: response.id || response.data?.id,
          name: this.memberForm.name,
          phone: this.memberForm.phone,
          email: this.memberForm.email,
          gender: this.memberForm.gender,
          address: this.memberForm.address,
          package: this.memberForm.package,
          startDate: this.memberForm.startDate,
          endDate: response.data?.endDate || this.calculateEndDate(this.memberForm.startDate, this.memberForm.package),
          amount: this.memberForm.amount,
          profileImageUrl: this.memberForm.profileImageUrl,
          status: 'active'
        };

        this.handleSuccess(memberData);
      },
      error: (error:any) => {
        console.error('Error creating member:', error);
        this.handleError(error);
      }
    });
  }

  /**
   * Update existing member using Service
   */
  private async updateMember(formData: FormData): Promise<void> {
    this.membersService.updateMember(this.memberId, formData).subscribe({
      next: (response:any) => {
        console.log('Member updated:', response);

        const memberData = {
          id: this.memberId,
          name: this.memberForm.name,
          phone: this.memberForm.phone,
          email: this.memberForm.email,
          gender: this.memberForm.gender,
          address: this.memberForm.address,
          package: this.memberForm.package,
          startDate: this.memberForm.startDate,
          endDate: response.data?.endDate || this.calculateEndDate(this.memberForm.startDate, this.memberForm.package),
          amount: this.memberForm.amount,
          profileImageUrl: this.memberForm.profileImageUrl,
          status: 'active'
        };

        this.handleSuccess(memberData);
      },
      error: (error:any) => {
        console.error('Error updating member:', error);
        this.handleError(error);
      }
    });
  }

  handleSuccess(memberData: any): void {
    this.isSubmitting = false;
    this.showSuccessAnimation = true;

    this.toastr.success('تم حفظ البيانات بنجاح!');

    setTimeout(() => {
      this.generatePDFWithBarcode(memberData);

      setTimeout(() => {
        this.showSuccessAnimation = false;
        this.router.navigate(['/members']);
      }, 1500);
    }, 1000);
  }

  /**
   * Generate PDF with Arabic support using HTML template
   */
  async generatePDFWithBarcode(memberData: any): Promise<void> {
    try {
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.width = '794px';
      container.style.backgroundColor = 'white';
      document.body.appendChild(container);

      const barcodeCanvas = document.createElement('canvas');
      JsBarcode(barcodeCanvas, String(memberData.id), {
        format: 'CODE128',
        width: 2,
        height: 60,
        displayValue: true,
        fontSize: 16,
        margin: 10
      });
      const barcodeDataUrl = barcodeCanvas.toDataURL();

      container.innerHTML = `
        <div style="width: 794px; height: 1123px; font-family: 'Cairo', Arial, sans-serif; background: white; padding: 0; margin: 0;">
          <div style="background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 48px; font-weight: bold;">IRON GYM</h1>
            <p style="margin: 10px 0 0 0; font-size: 20px;">بطاقة عضوية الجيم</p>
          </div>
          
          <div style="text-align: center; margin-top: 30px;">
            ${memberData.profileImageUrl ?
          `<img src="${memberData.profileImageUrl}" style="width: 150px; height: 150px; margin:0 auto; border-radius: 50%; object-fit: cover; border: 5px solid #22c55e;" />`
          : '<div style="width: 150px; height: 150px; border-radius: 50%; background: #f0fdf4; border: 5px solid #22c55e; margin: 0 auto; display: flex; align-items: center; justify-content: center; font-size: 80px;">👤</div>'}
          </div>

          <div style="text-align: center; margin: 20px 0;">
            <span style="background: #22c55e; color: white; padding: 10px 30px; border-radius: 25px; font-size: 16px; font-weight: bold;">✓ نشط</span>
          </div>
          
          <div style="text-align: center; margin-top: 20px;">
            <h2 style="font-size: 32px; color: #1f2937; margin: 0; font-weight: bold;">${memberData.name}</h2>
            <p style="font-size: 16px; color: #6b7280; margin: 10px 0;">رقم العضوية: ${memberData.id}</p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; width:100%;">
            <img src="${barcodeDataUrl}" style="max-width: 500px; margin: 0 auto;" />
          </div>
          
          <div style="background: #f0fdf4; margin: 30px 40px; padding: 30px; border-radius: 15px; border-right: 5px solid #22c55e;">
            <div style="margin-bottom: 15px; font-size: 16px; color: #1f2937;">
              <strong>📱 الهاتف:</strong> ${memberData.phone}
            </div>
            ${memberData.email ? `<div style="margin-bottom: 15px; font-size: 16px; color: #1f2937;"><strong>📧 البريد:</strong> ${memberData.email}</div>` : ''}
            ${memberData.address ? `<div style="margin-bottom: 15px; font-size: 16px; color: #1f2937;"><strong>📍 العنوان:</strong> ${memberData.address}</div>` : ''}
            
            <div style="margin-top: 25px; margin-bottom: 15px; font-size: 18px; color: #22c55e; font-weight: bold;">
              <strong>📦 الباقة:</strong> ${memberData.package}
            </div>
            <div style="margin-bottom: 15px; font-size: 18px; color: #22c55e; font-weight: bold;">
              <strong>📅 البداية:</strong> ${this.formatDate(memberData.startDate)}
            </div>
            <div style="margin-bottom: 15px; font-size: 18px; color: #22c55e; font-weight: bold;">
              <strong>⏰ الانتهاء:</strong> ${this.formatDate(memberData.endDate)}
            </div>
            <div style="margin-bottom: 15px; font-size: 18px; color: #22c55e; font-weight: bold;">
              <strong>💰 المبلغ:</strong> ${memberData.amount} ج.م
            </div>
          </div>
          
          <div style="background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); padding: 25px; text-align: center; color: white; position: absolute; bottom: 0; width: 794px;">
            <p style="margin: 0 0 10px 0; font-size: 14px;">يجب إحضار هذه البطاقة عند كل زيارة للجيم</p>
            <p style="margin: 0 0 10px 0; font-size: 14px;">في حالة فقدان البطاقة، يرجى إبلاغ الإدارة فوراً</p>
            <p style="margin: 0; font-size: 12px;">© 2025 IRON GYM - جميع الحقوق محفوظة</p>
          </div>
        </div>
      `;

      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });

      document.body.removeChild(container);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`بطاقة-عضوية-${memberData.name}-${memberData.id}.pdf`);

      this.toastr.success('تم تنزيل البطاقة بنجاح!');

    } catch (error) {
      console.error('Error generating PDF:', error);
      this.toastr.error('حدث خطأ في إنشاء البطاقة');
    }
  }

  calculateEndDate(startDate: string, packageType: string): string {
    const start = new Date(startDate);

    if (packageType.includes('نصف شهر')) {
      start.setDate(start.getDate() + 15);
    } else if (packageType.includes('شهري')) {
      start.setMonth(start.getMonth() + 1);
    } else if (packageType.includes('3 شهور')) {
      start.setMonth(start.getMonth() + 3);
    } else if (packageType.includes('6 شهور')) {
      start.setMonth(start.getMonth() + 6);
    } else if (packageType.includes('سنوي')) {
      start.setFullYear(start.getFullYear() + 1);
    }

    return start.toISOString().split('T')[0];
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '--';
    const date = new Date(dateStr);
    return date.toLocaleDateString('ar-EG');
  }

  handleError(error: any): void {
    this.isSubmitting = false;
    console.error('Error submitting member:', error);

    if (error.error && error.error.message) {
      this.showError(error.error.message);
    } else {
      this.showError('حدث خطأ أثناء حفظ البيانات. يرجى المحاولة مرة أخرى.');
    }
  }

  showError(message: string): void {
    this.toastr.error(message);
  }

  getStepProgress(): number {
    return (this.currentStep / this.totalSteps) * 100;
  }

  goBack(): void {
    this.location.back();
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onPackageChange(): void {
    // يمكن إضافة منطق تلقائي لملء المبلغ هنا
  }

  resetForm(): void {
    this.memberForm = {
      name: '',
      phone: '',
      email: '',
      birthDate: '',
      gender: '',
      address: '',
      weight: null,
      height: null,
      bodyFat: null,
      healthNotes: '',
      package: '',
      startDate: new Date().toISOString().split('T')[0],
      amount: 0,
      paymentMethod: '',
      profileImage: null,
      profileImageUrl: ''
    };
    this.imagePreview = null;
    this.currentStep = 1;
  }
}