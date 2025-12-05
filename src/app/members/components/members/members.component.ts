import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { MembersService } from '../../services/members.service';
import { ToastrService } from 'ngx-toastr';
import { MatPaginator, PageEvent } from '@angular/material/paginator';

interface Member {
  id: number;
  name: string;
  phone: string;
  email: string;
  package: string;
  joinDate: string;
  endDate: string;
  status: 'active' | 'expired' | 'frozen';
  profileImageUrl?: string;
  selected?: boolean;
}

interface MemberForm {
  name: string;
  phone: string;
  email: string;
  birthDate: string;
  gender: string;
  address: string;
  weight: number | null;
  height: number | null;
  bodyFat: number | null;
  healthNotes: string;
  package: string;
  startDate: string;
  amount: number | null;
  paymentMethod: string;
  profileImage: File | null;
}

@Component({
  selector: 'app-members',
  standalone: false,
  templateUrl: './members.component.html',
  styleUrls: ['./members.component.scss']
})
export class MembersComponent implements OnInit {

  // Base URL for images
  private readonly baseUrl = 'http://localhost:5277';

  // Stats
  stats = {
    total: 0,
    active: 0,
    expired: 0,
    frozen: 0
  };
  expiringMembers: any[] = [];
  // Members Data
  members: any[] = []; // 🔥 كل الأعضاء من Backend
  filteredMembers: Member[] = []; // 🔥 الأعضاء بعد الفلترة
  displayedMembers: Member[] = []; // 🔥 الأعضاء المعروضة في الصفحة الحالية

  // Search & Filter
  searchTerm = '';
  filterStatus = '';

  // Selection
  selectAll = false;

  // Pagination
  currentPage = 0;
  pageSize = 10;
  totalMembers = 0;
  pageSizeOptions = [5, 10, 25, 50, 100];

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  // Modals
  showAddModal = false;
  showViewModal = false;
  showDeleteModal = false;
  showSuccessAnimation = false;

  // Forms
  memberForm: MemberForm = this.getEmptyForm();
  editingMember: Member | null = null;
  selectedMember: Member | null = null;
  memberToDelete: Member | null = null;

  // Loading States
  isLoading = false;
  isSubmitting = false;

  constructor(
    public router: Router,
    private membersService: MembersService,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    if (!localStorage.getItem('iron-gym-token'))
      this.router.navigate(['/login'])
    this.loadAllMembers();
    this.loadStats();
    this.calculateExpiringMembers();
  }

  /**
   * Get full image URL
   */
  getImageUrl(imageUrl: string | undefined): string {
    if (!imageUrl) return 'assets/images/default-avatar.png';
    if (imageUrl.startsWith('http')) return imageUrl;

    // ✅ للـ production - استخدم الـ API URL الحقيقي
    const apiUrl = 'https://iron-gym.runasp.net'; // غيره للدومين بتاعك
    return `${apiUrl}${imageUrl}`;
  }
  /**
   * Handle image load error
   */
  handleImageError(event: any): void {
    event.target.src = 'assets/images/default-avatar.png';
  }

  /**
   * 🔥 Load all members from backend (Client-Side Filtering)
   */
  loadAllMembers(): void {
    this.isLoading = true;

    // جلب كل الأعضاء مرة واحدة (pageSize كبير)
    this.membersService.getMembers('', '', 1, 10000).subscribe({
      next: (response) => {
        console.log('All Members loaded:', response);

        // تحويل البيانات
        this.members = response.data.map((m: any) => ({
          id: m.id,
          name: m.name,
          phone: m.phone,
          email: m.email || '',
          package: m.package,
          joinDate: this.formatDateArabic(m.startDate),
          endDate: this.formatDateArabic(m.endDate),
          endDateRaw: m.endDate,
          status: this.determineStatus(m.endDate, m.status),
          profileImageUrl: m.profileImageUrl,
          selected: false
        }));

        // تطبيق الفلترة
        this.applyFilters();
        this.calculateExpiringMembers();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading members:', error);
        this.toastr.error('حدث خطأ في تحميل بيانات الأعضاء');
        this.isLoading = false;
      }
    });
  }

  /**
   * 🔥 Apply filters and search (Client-Side)
   */
  applyFilters(): void {
    // ابدأ بكل الأعضاء
    let filtered = [...this.members];

    // فلترة بالحالة
    if (this.filterStatus) {
      console.log('Filtering by status:', this.filterStatus);
      filtered = filtered.filter(m => m.status === this.filterStatus);
    }

    // فلترة بالبحث
    if (this.searchTerm) {
      const searchLower = this.searchTerm.toLowerCase();
      console.log('Searching for:', searchLower);
      filtered = filtered.filter(m =>
        m.name.toLowerCase().includes(searchLower) ||
        m.phone.includes(searchLower) ||
        (m.email && m.email.toLowerCase().includes(searchLower))
      );
    }

    // حفظ النتائج
    this.filteredMembers = filtered;
    this.totalMembers = filtered.length;

    console.log('Filtered members:', this.totalMembers);

    // تطبيق Pagination
    this.updateDisplayedMembers();
  }

  /**
   * 🔥 Update displayed members for current page
   */
  updateDisplayedMembers(): void {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.displayedMembers = this.filteredMembers.slice(startIndex, endIndex);

    console.log('Displaying members:', this.displayedMembers.length, 'from', startIndex, 'to', endIndex);
  }

  /**
   * Load statistics from backend
   */
  loadStats(): void {
    this.membersService.getDashboardStats().subscribe({
      next: (response) => {
        console.log('Stats loaded:', response);
        this.stats = {
          total: response.totalMembers.count,
          active: response.activeMembers.count,
          expired: response.expiredSubscriptions.count,
          frozen: 0
        };
      },
      error: (error) => {
        console.error('Error loading stats:', error);
      }
    });
  }

  /**
   * Format date to Arabic
   */
  private formatDateArabic(dateStr: string): string {
    if (!dateStr) return '--';

    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  }

  /**
   * Determine member status based on end date
   */
  private determineStatus(endDate: string, currentStatus: string): 'active' | 'expired' | 'frozen' {
    if (currentStatus === 'frozen') {
      return 'frozen';
    }

    try {
      const end = new Date(endDate);
      const now = new Date();

      if (end < now) {
        return 'expired';
      }

      return 'active';
    } catch {
      return currentStatus as any;
    }
  }

  // Empty Form
  private getEmptyForm(): MemberForm {
    return {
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
      amount: null,
      paymentMethod: '',
      profileImage: null
    };
  }

  /**
   * 🔥 Search - Client-Side filtering
   */
  onSearch(): void {
    console.log('🔍 Search Term:', this.searchTerm);
    this.currentPage = 0;
    if (this.paginator) {
      this.paginator.firstPage();
    }
    this.applyFilters();
  }

  /**
   * 🔥 Filter - Client-Side filtering
   */
  onFilter(): void {
    console.log('🔍 Filter Status:', this.filterStatus);
    this.currentPage = 0;
    if (this.paginator) {
      this.paginator.firstPage();
    }
    this.applyFilters();
  }

  // Selection
  onSelectAll(): void {
    this.displayedMembers.forEach(member => {
      member.selected = this.selectAll;
    });
  }

  /**
   * 🔥 Page Change - Update displayed members
   */
  onPageChange(event: PageEvent): void {
    console.log('Page changed:', event);
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.updateDisplayedMembers();
  }

  /**
   * 🔥 Refresh data after CRUD operations
   */
  refreshData(): void {
    this.loadAllMembers();
    this.loadStats();
  }

  // Member Actions
  viewMember(member: Member): void {
    this.membersService.getMember(member.id).subscribe({
      next: (response) => {
        this.selectedMember = {
          id: response.id,
          name: response.name,
          phone: response.phone,
          email: response.email || '',
          package: response.package,
          joinDate: this.formatDateArabic(response.startDate),
          endDate: this.formatDateArabic(response.endDate),
          status: this.determineStatus(response.endDate, response.status),
          profileImageUrl: response.profileImageUrl
        };
        this.showViewModal = true;
      },
      error: (error) => {
        console.error('Error loading member:', error);
        this.toastr.error('حدث خطأ في تحميل بيانات العضو');
      }
    });
  }

  editMember(member: Member): void {
    this.membersService.getMember(member.id).subscribe({
      next: (response: any) => {
        this.editingMember = member;

        this.memberForm = {
          name: response.name,
          phone: response.phone,
          email: response.email || '',
          birthDate: response.birthDate ? new Date(response.birthDate).toISOString().split('T')[0] : '',
          gender: response.gender || '',
          address: response.address || '',
          weight: response.weight,
          height: response.height,
          bodyFat: response.bodyFat,
          healthNotes: response.healthNotes || '',
          package: response.package,
          startDate: this.formatDateForInput(response.startDate),
          amount: response.amount,
          paymentMethod: response.paymentMethod || '',
          profileImage: null
        };

        this.showAddModal = true;
      },
      error: (error) => {
        console.error('Error loading member for edit:', error);
        this.toastr.error('حدث خطأ في تحميل بيانات العضو');
      }
    });
  }
  private formatDateForInput(dateStr: string): string {
    if (!dateStr) return '';

    try {
      const date = new Date(dateStr);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');

      return `${year}-${month}-${day}`;
    } catch {
      return '';
    }
  }
  editFromView(): void {
    if (this.selectedMember) {
      this.closeViewModal();
      this.editMember(this.selectedMember);
    }
  }

  deleteMember(member: Member): void {
    this.memberToDelete = member;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.memberToDelete = null;
  }

  confirmDelete(): void {
    if (this.memberToDelete) {
      this.membersService.deleteMember(this.memberToDelete.id).subscribe({
        next: () => {
          this.toastr.success(`تم حذف العضو "${this.memberToDelete!.name}" بنجاح`);
          this.closeDeleteModal();
          this.refreshData(); // 🔥 إعادة تحميل البيانات
        },
        error: (error) => {
          console.error('Error deleting member:', error);
          this.toastr.error(error.error?.message || 'حدث خطأ أثناء حذف العضو');
        }
      });
    }
  }

  // Modals
  openAddModal(): void {
    this.editingMember = null;
    this.memberForm = this.getEmptyForm();
    this.showAddModal = true;
  }

  closeAddModal(): void {
    this.showAddModal = false;
    this.editingMember = null;
    this.memberForm = this.getEmptyForm();
  }

  closeViewModal(): void {
    this.showViewModal = false;
    this.selectedMember = null;
  }

  closeModalOnBackdrop(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal')) {
      if (this.showAddModal) {
        this.closeAddModal();
      }
      if (this.showViewModal) {
        this.closeViewModal();
      }
    }
  }

  // Image Upload
  onImageSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      const maxSize = 5 * 1024 * 1024; // 5MB

      if (!allowedTypes.includes(file.type)) {
        this.toastr.error('نوع الملف غير مدعوم. يرجى اختيار صورة (JPG, PNG, GIF)');
        return;
      }

      if (file.size > maxSize) {
        this.toastr.error('حجم الصورة كبير جداً. الحد الأقصى 5MB');
        return;
      }

      this.memberForm.profileImage = file;
      this.toastr.success('تم اختيار الصورة بنجاح');
    }
  }

  onSubmitMember(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isSubmitting = true;

    const formData = new FormData();
    formData.append('name', this.memberForm.name);
    formData.append('phone', this.memberForm.phone);
    formData.append('email', this.memberForm.email || '');
    formData.append('gender', this.memberForm.gender);
    formData.append('package', this.memberForm.package);
    formData.append('startDate', this.memberForm.startDate);
    formData.append('paymentMethod', this.memberForm.paymentMethod);

    if (this.memberForm.birthDate) formData.append('birthDate', this.memberForm.birthDate);
    if (this.memberForm.address) formData.append('address', this.memberForm.address);
    if (this.memberForm.weight) formData.append('weight', String(this.memberForm.weight));
    if (this.memberForm.height) formData.append('height', String(this.memberForm.height));
    if (this.memberForm.bodyFat) formData.append('bodyFat', String(this.memberForm.bodyFat));
    if (this.memberForm.healthNotes) formData.append('healthNotes', this.memberForm.healthNotes);
    if (this.memberForm.amount) formData.append('amount', String(this.memberForm.amount));
    if (this.memberForm.profileImage) formData.append('profileImage', this.memberForm.profileImage);

    if (this.editingMember) {
      // Update
      this.membersService.updateMember(this.editingMember.id, formData).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.showSuccessAnimation = true;
          this.toastr.success('تم تحديث بيانات العضو بنجاح!');

          setTimeout(() => {
            this.showSuccessAnimation = false;
            this.closeAddModal();
            this.refreshData(); // 🔥 إعادة تحميل البيانات
          }, 1500);
        },
        error: (error) => {
          console.error('Error updating member:', error);
          this.toastr.error(error.error?.message || 'حدث خطأ أثناء تحديث البيانات');
          this.isSubmitting = false;
        }
      });
    } else {
      // Create
      this.membersService.createMember(formData).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.showSuccessAnimation = true;
          this.toastr.success('تم إضافة العضو بنجاح!');

          setTimeout(() => {
            this.showSuccessAnimation = false;
            this.closeAddModal();
            this.refreshData(); // 🔥 إعادة تحميل البيانات
          }, 1500);
        },
        error: (error) => {
          console.error('Error creating member:', error);
          this.toastr.error(error.error?.message || 'حدث خطأ أثناء إضافة العضو');
          this.isSubmitting = false;
        }
      });
    }
  }

  private validateForm(): boolean {
    if (!this.memberForm.name || !this.memberForm.name.trim()) {
      this.toastr.error('يرجى إدخال اسم العضو');
      return false;
    }

    if (!this.memberForm.phone || !this.memberForm.phone.trim()) {
      this.toastr.error('يرجى إدخال رقم الهاتف');
      return false;
    }

    const phoneRegex = /^01[0-2,5]{1}[0-9]{8}$/;
    if (!phoneRegex.test(this.memberForm.phone)) {
      this.toastr.error('رقم الهاتف غير صحيح. يجب أن يبدأ بـ 010, 011, 012, أو 015');
      return false;
    }

    if (!this.memberForm.gender) {
      this.toastr.error('يرجى اختيار النوع');
      return false;
    }

    if (!this.memberForm.package) {
      this.toastr.error('يرجى اختيار نوع الباقة');
      return false;
    }

    if (!this.memberForm.startDate) {
      this.toastr.error('يرجى إدخال تاريخ البداية');
      return false;
    }

    if (!this.memberForm.amount || this.memberForm.amount <= 0) {
      this.toastr.error('يرجى إدخال المبلغ المدفوع');
      return false;
    }

    if (!this.memberForm.paymentMethod) {
      this.toastr.error('يرجى اختيار طريقة الدفع');
      return false;
    }

    return true;
  }

  // Helper Methods
  getStatusClass(status: string): string {
    const classes: { [key: string]: string } = {
      'active': 'bg-green-100 text-green-700 border border-green-300',
      'expired': 'bg-red-100 text-red-700 border border-red-300',
      'frozen': 'bg-blue-100 text-blue-700 border border-blue-300'
    };
    return classes[status] || 'bg-gray-100 text-gray-700 border border-gray-300';
  }

  getStatusText(status: string): string {
    const texts: { [key: string]: string } = {
      'active': 'نشط ✅',
      'expired': 'منتهي ⚠️',
      'frozen': 'مجمد ❄️'
    };
    return texts[status] || 'غير معروف';
  }

  getPackageClass(packageType: string): string {
    if (packageType.includes('vip') || packageType.includes('VIP')) {
      return 'bg-gradient-to-r from-yellow-100 to-orange-100 text-orange-700 border border-orange-300';
    } else if (packageType.includes('premium') || packageType.includes('مميز')) {
      return 'bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 border border-purple-300';
    } else if (packageType.includes('شهري')) {
      return 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-700 border border-blue-300';
    } else if (packageType.includes('3 شهور')) {
      return 'bg-gradient-to-r from-indigo-100 to-blue-100 text-indigo-700 border border-indigo-300';
    } else if (packageType.includes('سنوي')) {
      return 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 border border-green-300';
    } else {
      return 'bg-gradient-to-r from-gray-100 to-slate-100 text-gray-700 border border-gray-300';
    }
  }

  getPackageText(packageType: string): string {
    return packageType;
  }

  onScan(value: string): void {
    const memberId = value.trim();
    if (memberId) {
      this.router.navigate(['/member', memberId]);
    }
  }
  calculateExpiringMembers(): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(today.getDate() + 3);
    threeDaysFromNow.setHours(23, 59, 59, 999);

    this.expiringMembers = this.members.filter(member => {
      const endDate = new Date(member.endDateRaw);
      return endDate >= today && endDate <= threeDaysFromNow && member.status === 'active';
    }).sort((a, b) => {
      return new Date(a.endDateRaw).getTime() - new Date(b.endDateRaw).getTime();
    });

    console.log('Expiring members:', this.expiringMembers);
  }

  getDaysRemaining(endDateRaw: string): number {
    try {
      const endDate = new Date(endDateRaw);
      const today = new Date();

      // امسح الوقت من التاريخين عشان نحسب الأيام بس
      const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
      const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      // احسب الفرق
      const diffTime = endDateOnly.getTime() - todayOnly.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      return diffDays >= 0 ? diffDays : 0;
    } catch (error) {
      console.error('Error calculating days:', error);
      return 0;
    }
  }
}