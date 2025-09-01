import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Users, Search, Download, MessageCircle, DollarSign, Calendar, 
  CheckCircle, Clock, XCircle, Filter, Eye, FileText, Send 
} from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { Member, MonthlyFee, MemberFilter, FeeReportFilter } from '../../../server/src/schema';

export function AdminDashboard() {
  const [members, setMembers] = useState<Member[]>([]);
  const [monthlyFees, setMonthlyFees] = useState<MonthlyFee[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState('members');

  // Filters
  const [memberFilter, setMemberFilter] = useState<MemberFilter>({});
  const [feeFilter, setFeeFilter] = useState<FeeReportFilter>({});

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await trpc.getMembers.query(memberFilter);
      setMembers(result);
    } catch (error) {
      console.error('Failed to load members:', error);
    } finally {
      setLoading(false);
    }
  }, [memberFilter]);

  const loadMonthlyFees = useCallback(async () => {
    setLoading(true);
    try {
      const result = await trpc.getMonthlyFees.query(feeFilter);
      setMonthlyFees(result);
    } catch (error) {
      console.error('Failed to load monthly fees:', error);
    } finally {
      setLoading(false);
    }
  }, [feeFilter]);

  useEffect(() => {
    if (selectedTab === 'members') {
      loadMembers();
    } else if (selectedTab === 'fees') {
      loadMonthlyFees();
    }
  }, [selectedTab, loadMembers, loadMonthlyFees]);

  const handleSendReminder = async (memberIds: number[], feeMonth: string) => {
    try {
      await trpc.sendFeeReminder.mutate({ member_ids: memberIds, fee_month: feeMonth });
      alert('Reminder berhasil dikirim!');
    } catch (error) {
      console.error('Failed to send reminder:', error);
      alert('Gagal mengirim reminder');
    }
  };

  const getStatusBadge = (status: 'UNPAID' | 'PENDING' | 'PAID') => {
    switch (status) {
      case 'PAID':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Lunas</Badge>;
      case 'PENDING':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
      case 'UNPAID':
        return <Badge className="bg-red-100 text-red-800 border-red-200">Belum Bayar</Badge>;
      default:
        return <Badge variant="secondary">-</Badge>;
    }
  };

  const currentMonth = new Date().toISOString().slice(0, 7);

  return (
    <div className="space-y-6">
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full max-w-2xl mx-auto">
          <TabsTrigger value="members" className="flex items-center">
            <Users className="w-4 h-4 mr-2" />
            Data Anggota
          </TabsTrigger>
          <TabsTrigger value="attendance" className="flex items-center">
            <Calendar className="w-4 h-4 mr-2" />
            Absensi
          </TabsTrigger>
          <TabsTrigger value="fees" className="flex items-center">
            <DollarSign className="w-4 h-4 mr-2" />
            Iuran Bulanan
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center">
            <FileText className="w-4 h-4 mr-2" />
            Laporan
          </TabsTrigger>
        </TabsList>

        {/* Members Tab */}
        <TabsContent value="members" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  Data Anggota
                </div>
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Export Excel
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-4">
                <div className="flex-1 min-w-[200px]">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Cari nama anggota..."
                      value={memberFilter.name || ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setMemberFilter((prev: MemberFilter) => ({ ...prev, name: e.target.value || undefined }))
                      }
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="min-w-[150px]">
                  <Select
                    value={memberFilter.is_active?.toString() || 'all'}
                    onValueChange={(value: string) =>
                      setMemberFilter((prev: MemberFilter) => ({
                        ...prev,
                        is_active: value === 'all' ? undefined : value === 'true',
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Status</SelectItem>
                      <SelectItem value="true">Aktif</SelectItem>
                      <SelectItem value="false">Non-Aktif</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={loadMembers} disabled={loading}>
                  <Filter className="w-4 h-4 mr-2" />
                  Filter
                </Button>
              </div>

              {/* Members Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No. Anggota</TableHead>
                      <TableHead>Nama Lengkap</TableHead>
                      <TableHead>Sekolah/Kelas</TableHead>
                      <TableHead>Nama Orang Tua</TableHead>
                      <TableHead>No. HP</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Tanggal Daftar</TableHead>
                      <TableHead>Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          <div className="flex items-center justify-center">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-2"></div>
                            Memuat data...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : members.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                          Tidak ada data anggota
                        </TableCell>
                      </TableRow>
                    ) : (
                      members.map((member: Member) => (
                        <TableRow key={member.id}>
                          <TableCell className="font-mono text-sm">
                            {member.member_number}
                          </TableCell>
                          <TableCell className="font-medium">
                            {member.full_name}
                          </TableCell>
                          <TableCell>{member.school_class}</TableCell>
                          <TableCell>{member.parent_name}</TableCell>
                          <TableCell>{member.parent_phone}</TableCell>
                          <TableCell>
                            {member.is_active ? (
                              <Badge className="bg-green-100 text-green-800 border-green-200">
                                Aktif
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-800 border-gray-200">
                                Non-Aktif
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {member.created_at.toLocaleDateString('id-ID')}
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-1">
                              <Button variant="outline" size="sm">
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button variant="outline" size="sm">
                                <MessageCircle className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Attendance Tab */}
        <TabsContent value="attendance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Laporan Absensi
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Alert>
                <Calendar className="h-4 w-4" />
                <AlertDescription>
                  Fitur laporan absensi sedang dalam pengembangan. 
                  Untuk saat ini, absensi dapat dicatat melalui mode Pelatih.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Monthly Fees Tab */}
        <TabsContent value="fees" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <DollarSign className="w-5 h-5 mr-2" />
                  Iuran Bulanan
                </div>
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                  <Button 
                    size="sm"
                    onClick={() => handleSendReminder([1,2,3], currentMonth)}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Kirim Reminder
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Fee Filters */}
              <div className="flex flex-wrap gap-4">
                <div className="min-w-[150px]">
                  <Select
                    value={feeFilter.fee_month || currentMonth}
                    onValueChange={(value: string) =>
                      setFeeFilter((prev: FeeReportFilter) => ({ ...prev, fee_month: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih Bulan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={currentMonth}>
                        {new Date(currentMonth + '-01').toLocaleDateString('id-ID', { 
                          month: 'long', 
                          year: 'numeric' 
                        })}
                      </SelectItem>
                      {/* Add more months dynamically */}
                    </SelectContent>
                  </Select>
                </div>
                <div className="min-w-[150px]">
                  <Select
                    value={feeFilter.status || 'all'}
                    onValueChange={(value: string) =>
                      setFeeFilter((prev: FeeReportFilter) => ({
                        ...prev,
                        status: value === 'all' ? undefined : value as 'UNPAID' | 'PENDING' | 'PAID',
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Status Pembayaran" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Status</SelectItem>
                      <SelectItem value="PAID">Lunas</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="UNPAID">Belum Bayar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={loadMonthlyFees} disabled={loading}>
                  <Filter className="w-4 h-4 mr-2" />
                  Filter
                </Button>
              </div>

              {/* Fee Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Card className="bg-green-50 border-green-200">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <CheckCircle className="w-8 h-8 text-green-600" />
                      <div className="ml-3">
                        <p className="text-sm font-medium text-green-600">Lunas</p>
                        <p className="text-2xl font-bold text-green-700">
                          {monthlyFees.filter(fee => fee.status === 'PAID').length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-yellow-50 border-yellow-200">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <Clock className="w-8 h-8 text-yellow-600" />
                      <div className="ml-3">
                        <p className="text-sm font-medium text-yellow-600">Pending</p>
                        <p className="text-2xl font-bold text-yellow-700">
                          {monthlyFees.filter(fee => fee.status === 'PENDING').length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-red-50 border-red-200">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <XCircle className="w-8 h-8 text-red-600" />
                      <div className="ml-3">
                        <p className="text-sm font-medium text-red-600">Belum Bayar</p>
                        <p className="text-2xl font-bold text-red-700">
                          {monthlyFees.filter(fee => fee.status === 'UNPAID').length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Fees Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Anggota</TableHead>
                      <TableHead>Periode</TableHead>
                      <TableHead>Jumlah</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Tgl. Bayar</TableHead>
                      <TableHead>Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <div className="flex items-center justify-center">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-2"></div>
                            Memuat data...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : monthlyFees.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          Tidak ada data iuran untuk filter yang dipilih
                        </TableCell>
                      </TableRow>
                    ) : (
                      monthlyFees.map((fee: MonthlyFee) => (
                        <TableRow key={fee.id}>
                          <TableCell className="font-medium">
                            {/* This would need member name - in real app would join with member data */}
                            Member #{fee.member_id}
                          </TableCell>
                          <TableCell>
                            {new Date(fee.fee_month + '-01').toLocaleDateString('id-ID', { 
                              month: 'long', 
                              year: 'numeric' 
                            })}
                          </TableCell>
                          <TableCell>
                            Rp {fee.amount.toLocaleString('id-ID')}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(fee.status)}
                          </TableCell>
                          <TableCell>
                            {fee.payment_date 
                              ? fee.payment_date.toLocaleDateString('id-ID')
                              : '-'
                            }
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-1">
                              <Button variant="outline" size="sm">
                                <Eye className="w-4 h-4" />
                              </Button>
                              {fee.status === 'PENDING' && (
                                <Button variant="outline" size="sm" className="text-green-600">
                                  Konfirmasi
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reports Tab */}
        <TabsContent value="reports" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="w-5 h-5 mr-2" />
                  Laporan Absensi
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-600">Generate laporan absensi per periode</p>
                <div className="space-y-2">
                  <Button className="w-full" variant="outline">
                    <Calendar className="w-4 h-4 mr-2" />
                    Laporan Bulanan
                  </Button>
                  <Button className="w-full" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Export ke Excel
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="w-5 h-5 mr-2" />
                  Laporan Keuangan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-600">Generate laporan pembayaran iuran</p>
                <div className="space-y-2">
                  <Button className="w-full" variant="outline">
                    <DollarSign className="w-4 h-4 mr-2" />
                    Rekap Pembayaran
                  </Button>
                  <Button className="w-full" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Export ke PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}