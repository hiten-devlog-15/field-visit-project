import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { ArrowLeft, Camera, Check, Plus, Activity, User, Loader2 } from 'lucide-react';

import { BottomNav } from './BottomNav';

import { toast } from 'sonner';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useRef } from 'react';




const platforms = [
  { id: 'amazon', name: 'Amazon', color: '#FF9900' },
  { id: 'flipkart', name: 'Flipkart', color: '#0EA5E9' },
  { id: 'myntra', name: 'Myntra', color: '#F472B6' },
  { id: 'meesho', name: 'Meesho', color: '#8B5CF6' },
  { id: 'ajio', name: 'Ajio', color: '#F59E0B' },
  { id: 'other', name: 'Other', color: '#64748B' },
];

const materials = [
  { id: 'plastic', name: 'Plastic', icon: '🥤', color: '#EF4444' },
  { id: 'cardboard', name: 'Cardboard', icon: '📦', color: '#F59E0B' },
  { id: 'thermocol', name: 'Thermocol', icon: '⬜', color: '#EC4899' },
  { id: 'mixed', name: 'Mixed', icon: '♻️', color: '#8B5CF6' },
  { id: 'paper', name: 'Paper', icon: '📄', color: '#06B6D4' },
  { id: 'metal', name: 'Metal', icon: '🔩', color: '#64748B' },
];

export function LogWasteForm() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [selectedPlatform, setSelectedPlatform] = useState('');
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [activeNav, setActiveNav] = useState('log');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [collectionMethod, setCollectionMethod] = useState<'Self Drop-off' | 'Request Pick-up'>('Self Drop-off');


  const toggleMaterial = (materialId: string) => {
    setSelectedMaterials(prev =>
      prev.includes(materialId)
        ? prev.filter(m => m !== materialId)
        : [...prev, materialId]
    );
  };

  const handlePhotoUpload = () => {
    fileInputRef.current?.click();
  };

  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Target: Max width 800px for a good balance of quality vs Firestore limit (1MB)
          const MAX_WIDTH = 800;
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject('Could not get canvas context');
          
          ctx.drawImage(img, 0, 0, width, height);
          
          // Quality 0.6 is very efficient (typically ~50-80KB for 800px)
          const base64 = canvas.toDataURL('image/jpeg', 0.6);
          resolve(base64);
        };
        img.onerror = reject;
        img.src = e.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
      toast.success('Photo captured successfully');
    }
  };



  const handleSubmit = async () => {
    if (!selectedPlatform) {
      toast.error('Please select an e-commerce platform');
      return;
    }
    if (selectedMaterials.length === 0) {
      toast.error('Please select at least one material type');
      return;
    }
    if (!photoFile) {
      toast.error('Please capture a photo of the waste');
      return;
    }


    const user = auth.currentUser;
    if (!user) {
      toast.error('You must be logged in to submit waste');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Compress image to Base64 String
      const base64Image = await compressImage(photoFile);

      // 2. Save order data to Firestore directly with Base64 image
      const orderData = {
        customer_id: user.uid,
        customer_name: user.displayName || user.email?.split('@')[0] || 'User',
        material: selectedMaterials.join(', '),
        platform: selectedPlatform,
        weight: 'To be verified', 
        status: 'pending',
        collection_method: collectionMethod,
        image_url: base64Image, // Now saving raw Base64 data
        created_at: serverTimestamp(),
        rejection_reason: ''
      };

      const docRef = await addDoc(collection(db, 'waste_orders'), orderData);
      console.log('Document written with ID:', docRef.id);
      
      alert('Log Submitted Successfully!'); // explicit user request
      toast.success('Waste log submitted successfully!');
      setTimeout(() => navigate('/track'), 1000);
    } catch (error: any) {
      console.error('Submission error:', error);
      toast.error('Failed to submit waste log.');
    } finally {
      setIsSubmitting(false);
    }

  };



  return (
    <div className="min-h-screen relative" style={{ maxWidth: '430px', margin: '0 auto', background: '#FAFAF8' }}>
      {/* Header */}
      <div
        className="relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #3B6D11 0%, #639922 100%)',
          borderRadius: '0 0 32px 32px',
          padding: '20px'
        }}
      >
        <div className="flex items-center gap-4 mb-2">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate('/customer')}
            className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </motion.button>
          <h1 className="text-2xl text-white">Log New Package</h1>
        </div>
        <p className="text-white/80 text-sm ml-14">Help us track packaging waste</p>
      </div>

      {/* Form Content */}
      <div className="p-5 space-y-6 pb-32">
        {/* Platform Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <label className="block mb-3 text-sm font-bold text-gray-500 uppercase tracking-wider">
            E-commerce Platform <span className="text-rose-500">*</span>
          </label>

          <div className="relative">
            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="w-full px-4 py-4 rounded-xl border border-input bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-ring transition-all"
              style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%233B6D11' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center' }}
            >
              <option value="">Select platform...</option>
              {platforms.map((platform) => (
                <option key={platform.id} value={platform.id}>
                  {platform.name}
                </option>
              ))}
            </select>
          </div>
        </motion.div>

        {/* Material Type Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <label className="block mb-3 text-sm font-bold text-gray-500 uppercase tracking-wider">
            Material Type <span className="text-rose-500">*</span>
          </label>

          <div className="grid grid-cols-3 gap-3">
            {materials.map((material) => {
              const isSelected = selectedMaterials.includes(material.id);
              return (
                <motion.button
                  key={material.id}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => toggleMaterial(material.id)}
                  className="relative p-4 rounded-xl border-2 transition-all"
                  style={{
                    borderColor: isSelected ? material.color : 'rgba(0,0,0,0.1)',
                    backgroundColor: isSelected ? `${material.color}10` : '#fff',
                  }}
                >
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center shadow-md"
                      style={{ backgroundColor: material.color }}
                    >
                      <Check className="w-4 h-4 text-white" />
                    </motion.div>
                  )}
                  <div className="text-3xl mb-2">{material.icon}</div>
                  <div className="text-xs font-medium" style={{ color: isSelected ? material.color : '#6B7280' }}>
                    {material.name}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* Collection Method Selection */}
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.25 }}
        >
          <label className="block mb-3 text-sm font-bold text-gray-500 uppercase tracking-wider">
            Collection Method <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'Self Drop-off', icon: '🚶‍♂️', desc: 'Drop at center' },
              { id: 'Request Pick-up', icon: '🚚', desc: 'Team collects it' }
            ].map(method => (
              <motion.button
                key={method.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => setCollectionMethod(method.id as 'Self Drop-off' | 'Request Pick-up')}
                className="relative p-4 rounded-xl border-2 transition-all flex flex-col items-center"
                style={{
                  borderColor: collectionMethod === method.id ? '#3B6D11' : 'rgba(0,0,0,0.1)',
                  backgroundColor: collectionMethod === method.id ? '#E8F4E0' : '#fff',
                }}
              >
                {collectionMethod === method.id && (
                  <div className="absolute top-2 right-2 text-[#3B6D11]">
                    <Check className="w-4 h-4" />
                  </div>
                )}
                <div className="text-2xl mb-1">{method.icon}</div>
                <div className="text-sm font-bold text-gray-700">{method.id}</div>
                <div className="text-[10px] text-gray-500">{method.desc}</div>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Photo Upload */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <label className="block mb-3 text-sm font-bold text-gray-500 uppercase tracking-wider">
            Verification Photo <span className="text-rose-500">*</span>
          </label>

          <div
            onClick={handlePhotoUpload}
            className="relative cursor-pointer border-2 border-dashed rounded-[16px] transition-all hover:border-primary/50"
            style={{
              borderColor: photo ? '#3B6D11' : 'rgba(0,0,0,0.15)',
              backgroundColor: photo ? '#E8F4E0' : '#fff',
              minHeight: '200px',
            }}
          >
            {photo ? (
              <div className="p-4">
                <div className="rounded-xl overflow-hidden bg-white mb-3 aspect-video relative">
                  <img 
                    src={photo} 
                    alt="Captured waste" 
                    className="w-full h-full object-cover" 
                  />
                </div>
                <div className="flex items-center gap-2 text-sm font-medium" style={{ color: '#3B6D11' }}>
                  <Check className="w-4 h-4" />
                  <span>Photo captured successfully</span>
                </div>
              </div>
            ) : (

              <div className="flex flex-col items-center justify-center py-12 px-4">
                <div className="w-16 h-16 rounded-full mb-4 flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #3B6D11 0%, #639922 100%)' }}>
                  <Camera className="w-8 h-8 text-white" />
                </div>
                <p className="text-center mb-1" style={{ color: '#3B6D11' }}>
                  Take a Photo to Geotag Waste
                </p>
                <p className="text-sm text-muted-foreground text-center">
                  Tap to capture photo with location
                </p>
              </div>
            )}
          </div>
          <input 
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            capture="environment"
            className="hidden"
          />
        </motion.div>


        {/* Submit Button */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full py-4 rounded-xl text-white transition-all shadow-lg shadow-black/15 flex items-center justify-center disabled:opacity-70 font-bold text-lg"
          style={{ background: 'linear-gradient(135deg, #3B6D11 0%, #4a8616 100%)' }}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Uploading...
            </>
          ) : 'Submit Waste Log'}
        </motion.button>

      </div>

      {/* Bottom Navigation */}
      <BottomNav active="log" />

    </div>
  );
}
