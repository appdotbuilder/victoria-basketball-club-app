import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Users, ClipboardList, DollarSign, QrCode } from 'lucide-react';

// Components
import { MemberRegistration } from '@/components/MemberRegistration';
import { AdminDashboard } from '@/components/AdminDashboard';
import { AttendanceScanner } from '@/components/AttendanceScanner';
// import { MonthlyFeeManager } from '@/components/MonthlyFeeManager';

import './App.css';

type AppMode = 'public' | 'admin' | 'coach';

function App() {
  const [mode, setMode] = useState<AppMode>('public');
  const [stats, setStats] = useState({
    totalMembers: 0,
    activeMembers: 0,
    pendingFees: 0,
    todayAttendance: 0
  });

  useEffect(() => {
    // Load basic stats for admin dashboard
    // This would be replaced with actual API calls
    setStats({
      totalMembers: 45,
      activeMembers: 42,
      pendingFees: 8,
      todayAttendance: 23
    });
  }, []);

  const renderPublicView = () => (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-orange-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-orange-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">🏀</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Victoria Basketball Club</h1>
                <p className="text-gray-600">Bergabunglah dengan komunitas basket terbaik</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => setMode('coach')}>
                <QrCode className="w-4 h-4 mr-2" />
                Pelatih
              </Button>
              <Button onClick={() => setMode('admin')}>
                Admin
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Daftarkan Anak Anda Sekarang! 🏀
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Bergabunglah dengan Victoria Basketball Club dan kembangkan bakat basket anak Anda 
            bersama pelatih profesional dan fasilitas terbaik.
          </p>
        </div>

        <MemberRegistration />
      </div>

      {/* Features */}
      <div className="bg-white py-16">
        <div className="container mx-auto px-4">
          <h3 className="text-3xl font-bold text-center mb-12">Mengapa Victoria Basketball Club?</h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-blue-600" />
              </div>
              <h4 className="text-xl font-semibold mb-2">Pelatih Berpengalaman</h4>
              <p className="text-gray-600">Tim pelatih profesional dengan sertifikasi nasional</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ClipboardList className="w-8 h-8 text-orange-600" />
              </div>
              <h4 className="text-xl font-semibold mb-2">Sistem Absensi Digital</h4>
              <p className="text-gray-600">Monitoring kehadiran dengan QR Code dan laporan real-time</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <DollarSign className="w-8 h-8 text-green-600" />
              </div>
              <h4 className="text-xl font-semibold mb-2">Pembayaran Mudah</h4>
              <p className="text-gray-600">Sistem iuran transparan dengan notifikasi otomatis</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAdminView = () => (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-orange-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">🏀</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Dashboard Admin</h1>
                <p className="text-sm text-gray-600">Victoria Basketball Club</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => setMode('public')}>
              Kembali ke Beranda
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Anggota</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalMembers}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Anggota Aktif</p>
                <p className="text-2xl font-bold text-gray-900">{stats.activeMembers}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Iuran Pending</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pendingFees}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <ClipboardList className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Hadir Hari Ini</p>
                <p className="text-2xl font-bold text-gray-900">{stats.todayAttendance}</p>
              </div>
            </div>
          </Card>
        </div>

        <AdminDashboard />
      </div>
    </div>
  );

  const renderCoachView = () => (
    <div className="min-h-screen bg-gray-50">
      {/* Coach Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-orange-500 rounded-full flex items-center justify-center">
                <QrCode className="text-white w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Absensi Latihan</h1>
                <p className="text-sm text-gray-600">Victoria Basketball Club</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => setMode('public')}>
              Kembali ke Beranda
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <AttendanceScanner />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {mode === 'public' && renderPublicView()}
      {mode === 'admin' && renderAdminView()}
      {mode === 'coach' && renderCoachView()}
    </div>
  );
}

export default App;