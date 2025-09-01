import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  DollarSign, Upload, CheckCircle, Clock, AlertTriangle, 
  User, CreditCard, Plus
} from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { Member, MonthlyFee, CreateMonthlyFee } from '../../../server/src/schema';

interface FeeStatusDisplayProps {
  member: Member;
  feeStatus: MonthlyFee | null;
  currentMonth: string;
}

function FeeStatusDisplay({ member, feeStatus, currentMonth }: FeeStatusDisplayProps) {
  const [uploadProof, setUploadProof] = useState(false);
  const [proofUrl, setProofUrl] = useState('');

  const handleUploadProof = async () => {
    if (!feeStatus || !proofUrl) return;
    
    try {
      await trpc.updateFeePayment.mutate({
        fee_id: feeStatus.id,
        status: 'PENDING',
        payment_proof_url: proofUrl,
        payment_date: new Date()
      });
      alert('Bukti pembayaran berhasil diupload! Menunggu konfirmasi admin.');
      setUploadProof(false);
      setProofUrl('');
    } catch (error) {
      console.error('Failed to upload payment proof:', error);
      alert('Gagal mengupload bukti pembayaran.');
    }
  };

  const getStatusInfo = () => {
    if (!feeStatus) {
      return {
        color: 'red',
        text: 'Belum Bayar',
        icon: AlertTriangle,
        canUpload: false
      };
    }

    switch (feeStatus.status) {
      case 'PAID':
        return {
          color: 'green',
          text: 'Lunas',
          icon: CheckCircle,
          canUpload: false
        };
      case 'PENDING':
        return {
          color: 'yellow',
          text: 'Menunggu Konfirmasi',
          icon: Clock,
          canUpload: false
        };
      case 'UNPAID':
        return {
          color: 'red',
          text: 'Belum Bayar',
          icon: AlertTriangle,
          canUpload: true
        };
      default:
        return {
          color: 'gray',
          text: 'Unknown',
          icon: AlertTriangle,
          canUpload: false
        };
    }
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center text-lg">
          <User className="w-5 h-5 mr-2" />
          {member.full_name}
        </CardTitle>
        <p className="text-sm text-gray-600">
          {member.member_number} • {member.school_class}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Status Iuran</p>
            <p className="text-base font-medium">
              {new Date(currentMonth + '-01').toLocaleDateString('id-ID', { 
                month: 'long', 
                year: 'numeric' 
              })}
            </p>
          </div>
          <Badge 
            className={`
              ${statusInfo.color === 'green' ? 'bg-green-100 text-green-800 border-green-200' : ''}
              ${statusInfo.color === 'yellow' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : ''}
              ${statusInfo.color === 'red' ? 'bg-red-100 text-red-800 border-red-200' : ''}
              ${statusInfo.color === 'gray' ? 'bg-gray-100 text-gray-800 border-gray-200' : ''}
            `}
          >
            <StatusIcon className="w-3 h-3 mr-1" />
            {statusInfo.text}
          </Badge>
        </div>

        {feeStatus && (
          <div className="bg-gray-50 rounded-lg p-3 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Jumlah:</span>
              <span className="font-medium">Rp {feeStatus.amount.toLocaleString('id-ID')}</span>
            </div>
            {feeStatus.payment_date && (
              <div className="flex justify-between text-sm">
                <span>Tgl. Bayar:</span>
                <span>{feeStatus.payment_date.toLocaleDateString('id-ID')}</span>
              </div>
            )}
          </div>
        )}

        {statusInfo.canUpload && (
          <div className="space-y-3">
            <Alert className="border-blue-200 bg-blue-50">
              <DollarSign className="h-4 w-4" />
              <AlertDescription className="text-blue-800">
                <strong>Cara Pembayaran:</strong><br />
                Transfer ke BCA 123-456-789 a.n. Victoria Basketball Club<br />
                Nominal: Rp {feeStatus?.amount.toLocaleString('id-ID') || '100.000'}
              </AlertDescription>
            </Alert>

            <Dialog open={uploadProof} onOpenChange={setUploadProof}>
              <DialogTrigger asChild>
                <Button className="w-full" variant="outline">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Bukti Transfer
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload Bukti Pembayaran</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>URL Bukti Transfer</Label>
                    <Input
                      placeholder="https://example.com/bukti-transfer.jpg"
                      value={proofUrl}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProofUrl(e.target.value)}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Upload foto ke cloud storage dan masukkan URL-nya di sini
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={() => setUploadProof(false)} variant="outline" className="flex-1">
                      Batal
                    </Button>
                    <Button onClick={handleUploadProof} disabled={!proofUrl} className="flex-1">
                      Upload
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {feeStatus?.status === 'PENDING' && (
          <Alert className="border-yellow-200 bg-yellow-50">
            <Clock className="h-4 w-4" />
            <AlertDescription className="text-yellow-800">
              Bukti pembayaran sedang diverifikasi admin. Mohon tunggu konfirmasi.
            </AlertDescription>
          </Alert>
        )}

        {feeStatus?.status === 'PAID' && feeStatus.payment_date && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription className="text-green-800">
              Pembayaran telah dikonfirmasi pada {feeStatus.payment_date.toLocaleDateString('id-ID')}. 
              Terima kasih! 🎉
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

export function MonthlyFeeManager() {
  const [members, setMembers] = useState<Member[]>([]);
  const [fees, setFees] = useState<MonthlyFee[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  // Fee creation form
  const [showCreateFee, setShowCreateFee] = useState(false);
  const [feeFormData, setFeeFormData] = useState<CreateMonthlyFee>({
    member_id: 0,
    fee_month: selectedMonth,
    amount: 100000
  });

  const loadMembers = useCallback(async () => {
    try {
      const result = await trpc.getMembers.query({ is_active: true });
      setMembers(result);
    } catch (error) {
      console.error('Failed to load members:', error);
    }
  }, []);

  const loadFees = useCallback(async () => {
    setLoading(true);
    try {
      const result = await trpc.getMonthlyFees.query({ fee_month: selectedMonth });
      setFees(result);
    } catch (error) {
      console.error('Failed to load fees:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    loadMembers();
    loadFees();
  }, [loadMembers, loadFees]);

  const handleCreateFee = async () => {
    if (!feeFormData.member_id) {
      alert('Pilih anggota terlebih dahulu');
      return;
    }

    try {
      await trpc.createMonthlyFee.mutate(feeFormData);
      alert('Iuran berhasil dibuat!');
      setShowCreateFee(false);
      setFeeFormData({
        member_id: 0,
        fee_month: selectedMonth,
        amount: 100000
      });
      loadFees();
    } catch (error) {
      console.error('Failed to create fee:', error);
      alert('Gagal membuat iuran');
    }
  };

  const getMemberFeeStatus = (memberId: number): MonthlyFee | null => {
    return fees.find((fee: MonthlyFee) => fee.member_id === memberId) || null;
  };

  const generateMonthOptions = () => {
    const options = [];
    const today = new Date();
    
    // Generate 6 months: 3 previous, current, 2 future
    for (let i = -3; i <= 2; i++) {
      const date = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const monthStr = date.toISOString().slice(0, 7);
      const displayName = date.toLocaleDateString('id-ID', { 
        month: 'long', 
        year: 'numeric' 
      });
      options.push({ value: monthStr, label: displayName });
    }
    
    return options;
  };

  const monthOptions = generateMonthOptions();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-green-600 to-blue-500 text-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2">Iuran Bulanan</h1>
              <p className="text-green-100">Kelola pembayaran iuran anggota</p>
            </div>
            <div className="text-right">
              <DollarSign className="w-12 h-12" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="parent" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto">
          <TabsTrigger value="parent">Portal Orang Tua</TabsTrigger>
          <TabsTrigger value="admin">Dashboard Admin</TabsTrigger>
        </TabsList>

        {/* Parent Portal */}
        <TabsContent value="parent" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  Status Iuran Anak
                </div>
                <div className="flex items-center space-x-2">
                  <Label className="text-sm">Periode:</Label>
                  <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {monthOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                  <span>Memuat data...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {members.slice(0, 6).map((member: Member) => (
                    <FeeStatusDisplay
                      key={member.id}
                      member={member}
                      feeStatus={getMemberFeeStatus(member.id)}
                      currentMonth={selectedMonth}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Admin Dashboard */}
        <TabsContent value="admin" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <CreditCard className="w-5 h-5 mr-2" />
                  Management Iuran
                </div>
                <div className="flex items-center space-x-2">
                  <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {monthOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Dialog open={showCreateFee} onOpenChange={setShowCreateFee}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        Buat Iuran
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Buat Iuran Baru</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Pilih Anggota</Label>
                          <Select
                            value={feeFormData.member_id.toString()}
                            onValueChange={(value: string) =>
                              setFeeFormData((prev: CreateMonthlyFee) => ({
                                ...prev,
                                member_id: parseInt(value),
                              }))
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Pilih anggota..." />
                            </SelectTrigger>
                            <SelectContent>
                              {members.map((member: Member) => (
                                <SelectItem key={member.id} value={member.id.toString()}>
                                  {member.full_name} - {member.member_number}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Periode</Label>
                          <Input
                            type="month"
                            value={feeFormData.fee_month}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setFeeFormData((prev: CreateMonthlyFee) => ({
                                ...prev,
                                fee_month: e.target.value,
                              }))
                            }
                          />
                        </div>
                        <div>
                          <Label>Jumlah (Rp)</Label>
                          <Input
                            type="number"
                            value={feeFormData.amount}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setFeeFormData((prev: CreateMonthlyFee) => ({
                                ...prev,
                                amount: parseInt(e.target.value) || 0,
                              }))
                            }
                          />
                        </div>
                        <div className="flex space-x-2">
                          <Button onClick={() => setShowCreateFee(false)} variant="outline" className="flex-1">
                            Batal
                          </Button>
                          <Button onClick={handleCreateFee} className="flex-1">
                            Buat Iuran
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Alert className="mb-6">
                <DollarSign className="h-4 w-4" />
                <AlertDescription>
                  <strong>Info Rekening:</strong> Transfer pembayaran ke BCA 123-456-789 a.n. Victoria Basketball Club
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {members.map((member: Member) => (
                  <FeeStatusDisplay
                    key={member.id}
                    member={member}
                    feeStatus={getMemberFeeStatus(member.id)}
                    currentMonth={selectedMonth}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}