import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  QrCode, Camera, UserCheck, AlertTriangle, CheckCircle, 
  Clock, Smartphone, Users
} from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { Member, ValidateQRResponse } from '../../../server/src/schema';

export function AttendanceScanner() {
  const [qrInput, setQrInput] = useState('');
  const [selectedMember, setSelectedMember] = useState<number | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [scanResult, setScanResult] = useState<ValidateQRResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [recordingAttendance, setRecordingAttendance] = useState(false);
  const [mode, setMode] = useState<'qr' | 'manual'>('qr');
  const [coachName] = useState('Pelatih');

  // Camera scanning state
  const [isScanning, setIsScanning] = useState(false);

  const loadMembers = useCallback(async () => {
    try {
      const result = await trpc.getMembers.query({ is_active: true });
      setMembers(result);
    } catch (error) {
      console.error('Failed to load members:', error);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleValidateQR = async () => {
    if (!qrInput.trim()) return;
    
    setIsLoading(true);
    try {
      const response = await trpc.validateQRCode.query(qrInput);
      setScanResult(response);
    } catch (error) {
      console.error('Failed to validate QR:', error);
      setScanResult({
        is_valid: false,
        member: null,
        current_fee_status: null,
        message: 'Terjadi kesalahan saat validasi QR Code'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRecordAttendance = async (memberId?: number, qrCode?: string) => {
    setRecordingAttendance(true);
    const today = new Date();
    
    try {
      if (qrCode) {
        // Record via QR
        await trpc.recordAttendanceByQR.mutate({
          qr_code: qrCode,
          training_date: today,
          recorded_by: coachName
        });
      } else if (memberId) {
        // Record manually
        await trpc.recordAttendanceManual.mutate({
          member_id: memberId,
          training_date: today,
          recorded_by: coachName
        });
      }
      
      alert('Absensi berhasil dicatat! ✅');
      
      // Reset form
      setQrInput('');
      setScanResult(null);
      setSelectedMember(null);
    } catch (error) {
      console.error('Failed to record attendance:', error);
      alert('Gagal mencatat absensi. Silakan coba lagi.');
    } finally {
      setRecordingAttendance(false);
    }
  };

  const startCameraScanning = () => {
    setIsScanning(true);
    // Initialize camera and QR scanner
    // Simulate scanning process for demonstration
    setTimeout(() => {
      const demoQRCode = 'VBC-' + Math.random().toString(36).substr(2, 8);
      setQrInput(demoQRCode);
      setIsScanning(false);
      handleValidateQR();
    }, 2000);
  };

  const stopCameraScanning = () => {
    setIsScanning(false);
  };

  const getCurrentDateTime = () => {
    return new Date().toLocaleString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-blue-600 to-orange-500 text-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2">Absensi Latihan</h1>
              <p className="text-blue-100">{getCurrentDateTime()}</p>
            </div>
            <div className="text-right">
              <p className="text-blue-100">Pelatih:</p>
              <p className="text-xl font-semibold">{coachName}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mode Selection */}
      <Tabs value={mode} onValueChange={(value: string) => setMode(value as 'qr' | 'manual')} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto">
          <TabsTrigger value="qr" className="flex items-center">
            <QrCode className="w-4 h-4 mr-2" />
            Scan QR Code
          </TabsTrigger>
          <TabsTrigger value="manual" className="flex items-center">
            <Users className="w-4 h-4 mr-2" />
            Input Manual
          </TabsTrigger>
        </TabsList>

        {/* QR Code Scanner Tab */}
        <TabsContent value="qr" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-center justify-center">
                <QrCode className="w-5 h-5 mr-2" />
                Scan QR Code Anggota
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Camera Scanner */}
              <div className="text-center space-y-4">
                {!isScanning ? (
                  <div className="space-y-4">
                    <div className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center mx-auto border-2 border-dashed border-gray-300">
                      <div className="text-center">
                        <Camera className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                        <p className="text-gray-500">Kamera Siap</p>
                      </div>
                    </div>
                    <Button
                      size="lg"
                      onClick={startCameraScanning}
                      className="bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600"
                    >
                      <Camera className="w-5 h-5 mr-2" />
                      Mulai Scan QR
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="w-48 h-48 bg-gradient-to-br from-blue-600 to-orange-500 rounded-lg flex items-center justify-center mx-auto">
                      <div className="text-center text-white">
                        <Smartphone className="w-12 h-12 mx-auto mb-2 animate-pulse" />
                        <p className="font-medium">Sedang Scanning...</p>
                        <p className="text-sm opacity-90">Arahkan kamera ke QR Code</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={stopCameraScanning}
                      className="mx-auto block"
                    >
                      Berhenti Scan
                    </Button>
                  </div>
                )}
              </div>

              {/* Manual QR Input */}
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold mb-4 text-center">Atau Input Manual</h3>
                <div className="flex space-x-2 max-w-md mx-auto">
                  <Input
                    placeholder="Masukkan kode QR..."
                    value={qrInput}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQrInput(e.target.value)}
                    onKeyDown={(e: React.KeyboardEvent) => e.key === 'Enter' && handleValidateQR()}
                  />
                  <Button 
                    onClick={handleValidateQR} 
                    disabled={isLoading || !qrInput.trim()}
                  >
                    {isLoading ? 'Validasi...' : 'Validasi'}
                  </Button>
                </div>
              </div>

              {/* QR Validation Result */}
              {scanResult && (
                <div className="border-t pt-6">
                  {scanResult.is_valid && scanResult.member ? (
                    <Card className="bg-green-50 border-green-200">
                      <CardContent className="p-6">
                        <div className="text-center mb-4">
                          <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-2" />
                          <h3 className="text-xl font-bold text-green-800">QR Code Valid!</h3>
                        </div>
                        
                        <div className="bg-white rounded-lg p-4 mb-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <Label className="text-gray-600">Nama Anggota</Label>
                              <p className="font-semibold text-lg">{scanResult.member.full_name}</p>
                            </div>
                            <div>
                              <Label className="text-gray-600">Nomor Anggota</Label>
                              <p className="font-mono">{scanResult.member.member_number}</p>
                            </div>
                            <div>
                              <Label className="text-gray-600">Sekolah/Kelas</Label>
                              <p>{scanResult.member.school_class}</p>
                            </div>
                            <div>
                              <Label className="text-gray-600">Status Iuran</Label>
                              {scanResult.current_fee_status === 'PAID' ? (
                                <Badge className="bg-green-100 text-green-800 border-green-200">
                                  Lunas
                                </Badge>
                              ) : scanResult.current_fee_status === 'PENDING' ? (
                                <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
                                  Pending
                                </Badge>
                              ) : (
                                <Badge className="bg-red-100 text-red-800 border-red-200">
                                  Belum Bayar
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        {scanResult.current_fee_status !== 'PAID' && (
                          <Alert className="mb-4 border-yellow-200 bg-yellow-50">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription className="text-yellow-800">
                              <strong>Peringatan:</strong> Iuran bulan ini belum lunas. 
                              Silakan ingatkan orang tua untuk melakukan pembayaran.
                            </AlertDescription>
                          </Alert>
                        )}

                        <Button
                          size="lg"
                          onClick={() => handleRecordAttendance(undefined, qrInput)}
                          disabled={recordingAttendance}
                          className="w-full bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600"
                        >
                          {recordingAttendance ? (
                            <>
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                              Mencatat Absensi...
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-5 h-5 mr-2" />
                              Catat Kehadiran
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  ) : (
                    <Alert className="border-red-200 bg-red-50">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription className="text-red-700">
                        <strong>QR Code Tidak Valid</strong><br />
                        {scanResult.message}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Manual Input Tab */}
        <TabsContent value="manual" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-center justify-center">
                <Users className="w-5 h-5 mr-2" />
                Pilih Anggota Manual
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="max-w-md mx-auto space-y-4">
                <div>
                  <Label htmlFor="member-select">Pilih Anggota</Label>
                  <Select
                    value={selectedMember?.toString() || ''}
                    onValueChange={(value: string) => setSelectedMember(parseInt(value))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Cari dan pilih anggota..." />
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

                {selectedMember && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    {(() => {
                      const member = members.find((m: Member) => m.id === selectedMember);
                      return member ? (
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Nama:</span>
                            <span className="font-semibold">{member.full_name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Nomor Anggota:</span>
                            <span className="font-mono">{member.member_number}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Sekolah:</span>
                            <span>{member.school_class}</span>
                          </div>
                        </div>
                      ) : null;
                    })()}
                  </div>
                )}

                <Button
                  size="lg"
                  onClick={() => selectedMember && handleRecordAttendance(selectedMember)}
                  disabled={!selectedMember || recordingAttendance}
                  className="w-full bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600"
                >
                  {recordingAttendance ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Mencatat Absensi...
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-5 h-5 mr-2" />
                      Catat Kehadiran
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Quick Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4 text-center">
            <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="font-semibold text-blue-800">Jam Latihan</p>
            <p className="text-sm text-blue-600">16:00 - 18:00 WIB</p>
          </CardContent>
        </Card>

        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4 text-center">
            <UserCheck className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="font-semibold text-green-800">Hadir Hari Ini</p>
            <p className="text-2xl font-bold text-green-700">0</p>
          </CardContent>
        </Card>

        <Card className="bg-orange-50 border-orange-200">
          <CardContent className="p-4 text-center">
            <Users className="w-8 h-8 text-orange-600 mx-auto mb-2" />
            <p className="font-semibold text-orange-800">Total Anggota Aktif</p>
            <p className="text-2xl font-bold text-orange-700">{members.length}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}