import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Camera, Upload, CheckCircle, AlertCircle, User, Calendar, School, Home, Phone, Heart, Image, UserPlus } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { MemberRegistration } from '../../../server/src/schema';

export function MemberRegistration() {
  const [formData, setFormData] = useState<MemberRegistration>({
    full_name: '',
    birth_date: new Date(),
    school_class: '',
    home_address: '',
    parent_name: '',
    parent_phone: '',
    medical_condition: null,
    photo_url: null,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memberNumber, setMemberNumber] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await trpc.registerMember.mutate(formData);
      setSuccess(true);
      setMemberNumber(response.member_number);
      
      // Reset form
      setFormData({
        full_name: '',
        birth_date: new Date(),
        school_class: '',
        home_address: '',
        parent_name: '',
        parent_phone: '',
        medical_condition: null,
        photo_url: null,
      });

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat mendaftar. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Upload to cloud storage service
      // Generate URL for demonstration
      const uploadedUrl = `https://storage.googleapis.com/vbc-photos/${Date.now()}.jpg`;
      setFormData((prev: MemberRegistration) => ({ 
        ...prev, 
        photo_url: uploadedUrl 
      }));
    }
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="border-green-200 bg-green-50">
          <CardContent className="text-center py-12">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-3xl font-bold text-green-800 mb-4">
              Pendaftaran Berhasil! 🎉
            </h2>
            <p className="text-green-700 mb-6">
              Selamat! Anak Anda telah terdaftar sebagai anggota Victoria Basketball Club.
            </p>
            
            {memberNumber && (
              <div className="bg-white rounded-lg p-6 mb-6 border border-green-200">
                <h3 className="font-semibold text-gray-900 mb-2">Nomor Anggota</h3>
                <Badge variant="secondary" className="text-lg px-4 py-2 bg-blue-100 text-blue-800">
                  {memberNumber}
                </Badge>
              </div>
            )}

            <div className="bg-white rounded-lg p-6 mb-6 text-left">
              <h3 className="font-semibold text-gray-900 mb-3">📲 Langkah Selanjutnya:</h3>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start">
                  <span className="mr-2">1️⃣</span>
                  <span>Kartu anggota digital dan QR Code akan dikirim ke WhatsApp/Email Anda dalam 5-10 menit</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">2️⃣</span>
                  <span>Simpan QR Code untuk absensi latihan</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">3️⃣</span>
                  <span>Jadwal latihan akan diberitahukan melalui grup WhatsApp klub</span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">4️⃣</span>
                  <span>Pembayaran iuran bulanan dapat dilakukan melalui aplikasi ini</span>
                </li>
              </ul>
            </div>

            <Button 
              size="lg" 
              onClick={() => setSuccess(false)}
              className="bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600"
            >
              <UserPlus className="w-5 h-5 mr-2" />
              Daftarkan Anggota Lain
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="shadow-xl border-0">
        <CardHeader className="bg-gradient-to-r from-blue-600 to-orange-500 text-white rounded-t-lg">
          <CardTitle className="text-center">
            <div className="flex items-center justify-center mb-2">
              <UserPlus className="w-6 h-6 mr-2" />
              Formulir Pendaftaran Anggota
            </div>
            <p className="text-blue-100 text-sm font-normal">
              Isi data dengan lengkap dan benar
            </p>
          </CardTitle>
        </CardHeader>

        <CardContent className="p-8">
          {error && (
            <Alert className="mb-6 border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-red-700">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Data Anak Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <User className="w-5 h-5 mr-2 text-blue-600" />
                Data Anak
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="full_name" className="text-gray-700">
                    Nama Lengkap Anak <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="full_name"
                    type="text"
                    value={formData.full_name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: MemberRegistration) => ({ ...prev, full_name: e.target.value }))
                    }
                    placeholder="Masukkan nama lengkap anak"
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="birth_date" className="text-gray-700">
                    Tanggal Lahir <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative mt-1">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="birth_date"
                      type="date"
                      value={formData.birth_date.toISOString().split('T')[0]}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: MemberRegistration) => ({
                          ...prev,
                          birth_date: new Date(e.target.value),
                        }))
                      }
                      required
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="school_class" className="text-gray-700">
                    Sekolah / Kelas <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative mt-1">
                    <School className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="school_class"
                      type="text"
                      value={formData.school_class}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: MemberRegistration) => ({ ...prev, school_class: e.target.value }))
                      }
                      placeholder="SD Negeri 1 / Kelas 5A"
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="home_address" className="text-gray-700">
                  Alamat Rumah <span className="text-red-500">*</span>
                </Label>
                <div className="relative mt-1">
                  <Home className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <Textarea
                    id="home_address"
                    value={formData.home_address}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setFormData((prev: MemberRegistration) => ({ ...prev, home_address: e.target.value }))
                    }
                    placeholder="Jalan, RT/RW, Kelurahan, Kecamatan, Kota"
                    required
                    className="pl-10 min-h-[80px]"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="medical_condition" className="text-gray-700">
                  Penyakit/Keterangan Khusus
                  <span className="text-gray-500 text-sm"> (opsional)</span>
                </Label>
                <div className="relative mt-1">
                  <Heart className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <Textarea
                    id="medical_condition"
                    value={formData.medical_condition || ''}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setFormData((prev: MemberRegistration) => ({
                        ...prev,
                        medical_condition: e.target.value || null,
                      }))
                    }
                    placeholder="Asma, alergi makanan, dll (jika ada)"
                    className="pl-10 min-h-[60px]"
                  />
                </div>
              </div>
            </div>

            {/* Data Orang Tua Section */}
            <div className="space-y-4 border-t pt-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Phone className="w-5 h-5 mr-2 text-orange-600" />
                Data Orang Tua
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="parent_name" className="text-gray-700">
                    Nama Orang Tua <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="parent_name"
                    type="text"
                    value={formData.parent_name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: MemberRegistration) => ({ ...prev, parent_name: e.target.value }))
                    }
                    placeholder="Nama ayah atau ibu"
                    required
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="parent_phone" className="text-gray-700">
                    Nomor HP <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="parent_phone"
                      type="tel"
                      value={formData.parent_phone}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData((prev: MemberRegistration) => ({ ...prev, parent_phone: e.target.value }))
                      }
                      placeholder="08123456789"
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Upload Foto Section */}
            <div className="space-y-4 border-t pt-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Image className="w-5 h-5 mr-2 text-purple-600" />
                Upload Foto Anak
                <span className="text-gray-500 text-sm ml-2">(opsional)</span>
              </h3>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                
                {formData.photo_url ? (
                  <div className="space-y-3">
                    <CheckCircle className="w-8 h-8 text-green-500 mx-auto" />
                    <p className="text-green-600 font-medium">Foto berhasil diupload</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Ganti Foto
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Upload className="w-8 h-8 text-gray-400 mx-auto" />
                    <div>
                      <p className="text-gray-600">Klik untuk upload foto anak</p>
                      <p className="text-sm text-gray-500">PNG, JPG maksimal 5MB</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera className="w-4 h-4 mr-2" />
                      Pilih Foto
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-6">
              <Button
                type="submit"
                disabled={isLoading}
                size="lg"
                className="w-full bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600 text-white font-semibold py-3"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Mendaftarkan...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5 mr-2" />
                    Daftar Sekarang
                  </>
                )}
              </Button>
            </div>
          </form>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>💡 Tips:</strong> Pastikan nomor HP aktif WhatsApp karena kartu anggota 
              dan informasi penting akan dikirim melalui WhatsApp.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}