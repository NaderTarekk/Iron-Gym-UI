import { Component, OnInit } from '@angular/core';
import { Member } from '../../../models/Member';
import { ActivatedRoute, Router } from '@angular/router';
import { MainService } from '../../../main/services/main.service';
import { ToastrService } from 'ngx-toastr';
import { MembersService } from '../../services/members.service';

@Component({
  selector: 'app-member-details',
  standalone: false,
  templateUrl: './member-details.component.html',
  styleUrl: './member-details.component.scss'
})
export class MemberDetailsComponent implements OnInit {
  member: any;
  isLoading = false;
  daysRemaining = 0;
  isExpired = false;
  isExpiringSoon = false;
  private readonly baseUrl = 'http://localhost:5277';
  hasAttendanceToday = false;  // 🔥 جديد
  attendanceTime: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private service: MembersService,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const memberId = params['id'];
      if (memberId) {
        this.loadMemberDetails(memberId);
      }
    });
  }
  getImageUrl(imageUrl: string | undefined): string {
    if (!imageUrl) return 'assets/images/default-avatar.png';
    if (imageUrl.startsWith('http')) return imageUrl;

    // ✅ للـ production - استخدم الـ API URL الحقيقي
    const apiUrl = 'https://iron-gym.runasp.net'; // غيره للدومين بتاعك
    return `${apiUrl}${imageUrl}`;
  }

  loadMemberDetails(id: any): void {
    this.isLoading = true;
    this.service.getMember(id).subscribe({
      next: (response: Member) => {
        this.member = response;
        console.log(this.member);

        this.calculateDaysRemaining();
        this.checkTodayAttendance(id); 
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading member:', error);
        this.isLoading = false;
        this.toastr.error('لم يتم العثور على العضو', 'خطأ');
        setTimeout(() => {
          this.router.navigate(['/scan']);
        }, 2000);
      }
    });
  }

  checkTodayAttendance(memberId: number): void {
    this.service.checkTodayAttendance(memberId).subscribe({
      next: (response: any) => {
        this.hasAttendanceToday = response.hasAttendedToday;

        if (this.hasAttendanceToday) {
          this.attendanceTime = response.attendanceTime;

          // 🔥 عرض رسالة تحذير برتقالية
          this.toastr.warning(
            `⚠️ لقد سجلت الحضور اليوم في ${new Date(this.attendanceTime).toLocaleTimeString('ar-EG')}`,
            this.member.name,
            { timeOut: 6000, progressBar: true }
          );
        } else {
          // 🔥 تسجيل الحضور تلقائياً + رسالة خضراء
          this.recordAttendance();
        }
      },
      error: (error) => {
        console.error('Error checking attendance:', error);
      }
    });
  }

  recordAttendance(): void {
    if (!this.member) return;

    this.service.recordAttendance(this.member.id).subscribe({
      next: (response: any) => {
        if (response.success) {
          // 🔥 رسالة ترحيب خضراء
          this.toastr.success(
            `✅ تم تسجيل حضورك بنجاح! استمتع بتمرينك اليوم 💪`,
            `مرحباً ${this.member.name}`,
            { timeOut: 5000, progressBar: true }
          );
          this.hasAttendanceToday = true;
          this.attendanceTime = response.attendanceTime;
        }
      },
      error: (error: any) => {
        console.error('Error recording attendance:', error);
        if (error.error?.message) {
          this.toastr.error(error.error.message, 'خطأ');
        } else {
          this.toastr.error('حدث خطأ أثناء تسجيل الحضور', 'خطأ');
        }
      }
    });
  }

  calculateDaysRemaining(): void {
    if (this.member?.endDate) {
      const endDate = new Date(this.member.endDate);  // 🔥 استخدم endDate
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      endDate.setHours(0, 0, 0, 0);  // 🔥 مهم

      const diffTime = endDate.getTime() - today.getTime();
      this.daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      this.isExpired = this.daysRemaining < 0;
      this.isExpiringSoon = this.daysRemaining >= 0 && this.daysRemaining <= 7;

      console.log('End Date:', endDate);
      console.log('Days Remaining:', this.daysRemaining);  // 🔥 للتأكد
    }
  }

  getStatusClass(): string {
    if (this.isExpired) return 'bg-red-100 text-red-700 border-red-300';
    if (this.isExpiringSoon) return 'bg-orange-100 text-orange-700 border-orange-300';
    return 'bg-green-100 text-green-700 border-green-300';
  }

  getStatusText(): string {
    if (this.isExpired) return '❌ منتهي';
    if (this.isExpiringSoon) return '⚠️ قرب الانتهاء';
    return '✅ نشط';
  }

  editMember(): void {
    if (this.member) {
      this.router.navigate(['/edit-member', this.member.id]);
    }
  }

  printMemberCard(): void {
    window.print();
  }

}
