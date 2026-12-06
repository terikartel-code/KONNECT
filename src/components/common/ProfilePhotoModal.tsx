import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Trash2, Upload, X } from 'lucide-react';
import { CAMPUS_IMAGES } from '../../data/seedData';
import { captureVideoFrameAsDataUrl, processAvatarFile } from '../../utils/mediaStorage';

export const AVATAR_GRADIENT_OPTIONS = [
  'from-rose-500 to-orange-400',
  'from-sky-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-violet-500 to-fuchsia-600',
  'from-amber-500 to-rose-500',
];

const CAMPUS_PRESET_AVATARS = [
  { label: 'Portrait', url: CAMPUS_IMAGES.studentPortrait },
  { label: 'Studio', url: CAMPUS_IMAGES.artSketchbook },
  { label: 'Quad', url: CAMPUS_IMAGES.quadSunset },
  { label: 'Hoops', url: CAMPUS_IMAGES.basketballGym },
  { label: 'Robotics', url: CAMPUS_IMAGES.roboticsLab },
  { label: 'Friday Night', url: CAMPUS_IMAGES.footballNight },
];

interface ProfilePhotoModalProps {
  title?: string;
  fullName: string;
  username: string;
  initialAvatarUrl?: string;
  initialAvatarColor: string;
  onSave: (result: { avatarUrl?: string; avatarColor: string }) => void;
  onClose: () => void;
}

export const ProfilePhotoModal: React.FC<ProfilePhotoModalProps> = ({
  title,
  fullName,
  username,
  initialAvatarUrl,
  initialAvatarColor,
  onSave,
  onClose,
}) => {
  const [draftUrl, setDraftUrl] = useState<string | undefined>(initialAvatarUrl);
  const [draftColor, setDraftColor] = useState<string>(initialAvatarColor);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleOpenCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera is not available in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError('Camera permission denied or no camera found. You can upload a photo instead.');
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current) return;
    const dataUrl = captureVideoFrameAsDataUrl(videoRef.current, 400);
    if (dataUrl) {
      setDraftUrl(dataUrl);
      stopCamera();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);
    setCameraError(null);
    try {
      const compressed = await processAvatarFile(file, 400);
      setDraftUrl(compressed);
      stopCamera();
    } catch {
      setCameraError('Could not read that image file. Try a PNG or JPG.');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  const initials = (fullName || username || 'KN')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const resolvedTitle =
    title || (initialAvatarUrl ? 'Change Profile Picture' : 'Add Profile Picture');

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="font-display font-bold text-base">{resolvedTitle}</h3>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Preview or Live Camera Stage */}
          <div className="flex flex-col items-center gap-3">
            {cameraActive ? (
              <div className="relative w-44 h-44 rounded-full overflow-hidden border-4 border-sky-500 bg-zinc-950 shadow-lg">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              </div>
            ) : (
              <div
                className={`w-28 h-28 rounded-full overflow-hidden bg-gradient-to-br ${draftColor} flex items-center justify-center text-white font-display font-bold text-3xl border-2 border-zinc-200 dark:border-zinc-700 shadow-sm`}
              >
                {draftUrl ? (
                  <img
                    src={draftUrl}
                    alt={fullName || username}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
            )}

            {cameraActive ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Capture Photo</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Cancel Camera
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{processing ? 'Processing...' : 'Upload Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Take Photo</span>
                </button>
                {draftUrl && (
                  <button
                    type="button"
                    onClick={() => setDraftUrl(undefined)}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {cameraError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 text-center">{cameraError}</p>
            )}
          </div>

          {/* Campus Presets */}
          <div>
            <div className="text-xs font-semibold text-zinc-500 mb-2">Campus Photo Presets</div>
            <div className="grid grid-cols-6 gap-2">
              {CAMPUS_PRESET_AVATARS.map((item) => {
                const selected = draftUrl === item.url;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setDraftUrl(item.url);
                    }}
                    title={item.label}
                    className={`relative aspect-square rounded-full overflow-hidden border-2 transition-transform hover:scale-105 cursor-pointer ${
                      selected
                        ? 'border-sky-500 ring-2 ring-sky-500/30'
                        : 'border-zinc-200 dark:border-zinc-700'
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Initials Gradient Picker */}
          <div>
            <div className="text-xs font-semibold text-zinc-500 mb-2">
              Or Use Initials Badge Color
            </div>
            <div className="flex items-center gap-2.5">
              {AVATAR_GRADIENT_OPTIONS.map((c) => {
                const selected = !draftUrl && draftColor === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setDraftUrl(undefined);
                      setDraftColor(c);
                    }}
                    className={`w-8 h-8 rounded-full bg-gradient-to-br ${c} flex items-center justify-center text-white cursor-pointer ${
                      selected ? 'ring-2 ring-sky-500 ring-offset-2 dark:ring-offset-zinc-900' : ''
                    }`}
                    aria-label="Pick initials color"
                  >
                    {selected && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onSave({ avatarUrl: draftUrl, avatarColor: draftColor });
            }}
            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
          >
            Save Photo
          </button>
        </div>
      </div>
    </div>
  );
};
