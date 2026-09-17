import React, { useState } from 'react';
import { StaffUser, Patient } from '../../types';
import { store } from '../../services/store';
import { uploadProfilePhotoToStorage } from '../../services/firebase';
import { Camera, Upload, X, Check, Loader2, User } from 'lucide-react';

interface ProfilePhotoModalProps {
  user: StaffUser | Patient;
  userType: 'staff' | 'patient';
  onClose: () => void;
  onPhotoUpdated?: (newUrl: string) => void;
}

export const ProfilePhotoModal: React.FC<ProfilePhotoModalProps> = ({
  user,
  userType,
  onClose,
  onPhotoUpdated,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(user.photoUrl || null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        setErrorMsg('Please select a valid image file (JPG, PNG, WEBP).');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg('Image size must be less than 5MB.');
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const folder = userType === 'staff' ? 'profile_photos/staff' : 'profile_photos/patients';
      const downloadUrl = await uploadProfilePhotoToStorage(selectedFile, folder);

      if (userType === 'staff') {
        const updatedStaff: StaffUser = {
          ...(user as StaffUser),
          photoUrl: downloadUrl,
        };
        store.updateStaff(updatedStaff);
      } else {
        const updatedPatient: Patient = {
          ...(user as Patient),
          photoUrl: downloadUrl,
        };
        store.updatePatient(updatedPatient);
      }

      setSuccessMsg('Profile photo updated and saved to Firebase Storage!');
      if (onPhotoUpdated) {
        onPhotoUpdated(downloadUrl);
      }

      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      console.error('Error uploading photo:', err);
      setErrorMsg(err?.message || 'Failed to upload photo. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = () => {
    setIsUploading(true);
    try {
      if (userType === 'staff') {
        const updatedStaff: StaffUser = {
          ...(user as StaffUser),
          photoUrl: '',
        };
        store.updateStaff(updatedStaff);
      } else {
        const updatedPatient: Patient = {
          ...(user as Patient),
          photoUrl: '',
        };
        store.updatePatient(updatedPatient);
      }
      setPreviewUrl(null);
      setSelectedFile(null);
      setSuccessMsg('Profile photo removed.');
      if (onPhotoUpdated) {
        onPhotoUpdated('');
      }
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err: any) {
      setErrorMsg('Failed to remove photo.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-scale-up">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-teal-50 text-teal-600 border border-teal-100">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Update Profile Photo</h3>
              <p className="text-[11px] text-slate-500 font-medium">Stored securely in Firebase Storage</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="bg-rose-50 text-rose-800 border border-rose-200 text-xs p-3 rounded-xl mb-3 font-semibold">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs p-3 rounded-xl mb-3 font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Current Photo Preview */}
        <div className="text-center my-4">
          <div className="relative inline-block">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={user.name}
                className="w-24 h-24 rounded-full object-cover border-4 border-teal-500 shadow-md mx-auto"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-teal-100 text-teal-700 font-extrabold text-2xl flex items-center justify-center border-4 border-teal-200 shadow-sm mx-auto">
                {user.name.substring(0, 2).toUpperCase()}
              </div>
            )}

            <label
              htmlFor="photo-file-input"
              className="absolute bottom-0 right-0 bg-teal-600 hover:bg-teal-500 text-white p-2 rounded-full cursor-pointer shadow-lg transition-transform hover:scale-105 border-2 border-white"
              title="Select New Photo"
            >
              <Upload className="w-3.5 h-3.5" />
            </label>
            <input
              id="photo-file-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          <p className="text-xs font-bold text-slate-800 mt-2">{user.name}</p>
          <p className="text-[10px] text-slate-500 font-mono">
            {userType === 'staff' ? (user as StaffUser).role.toUpperCase() : `PATIENT (${user.id})`}
          </p>
        </div>

        {/* Buttons */}
        <div className="space-y-2 pt-2">
          {selectedFile ? (
            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="w-full py-2.5 rounded-xl text-xs font-extrabold text-white bg-teal-600 hover:bg-teal-500 shadow-md shadow-teal-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading to Firebase Storage...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Upload & Save Photo</span>
                </>
              )}
            </button>
          ) : (
            <label
              htmlFor="photo-file-input"
              className="w-full py-2.5 rounded-xl text-xs font-extrabold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-teal-600" />
              <span>Choose Image File</span>
            </label>
          )}

          {user.photoUrl && !selectedFile && (
            <button
              type="button"
              onClick={handleRemovePhoto}
              disabled={isUploading}
              className="w-full py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
            >
              Remove Photo
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
