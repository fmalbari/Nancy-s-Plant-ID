import React, { useState, useRef, useCallback, useEffect } from 'react';
import { UploadIcon } from './icons/UploadIcon';
import { CameraIcon } from './icons/CameraIcon';

interface ImageUploaderProps {
  onImageSelect: (file: File) => void;
  isAnalyzing: boolean;
  uploadedImage: string | null;
  clearImage: () => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelect, isAnalyzing, uploadedImage, clearImage }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  const handleResetZoom = useCallback(() => {
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    handleResetZoom();
  }, [uploadedImage, handleResetZoom]);
  
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (zoom <= 1 || isAnalyzing) return;
    e.preventDefault();
    setIsPanning(true);
    setPanStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  }, [zoom, isAnalyzing, position.x, position.y]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isPanning) return;
    e.preventDefault();
    setPosition({
      x: e.clientX - panStart.x,
      y: e.clientY - panStart.y,
    });
  }, [isPanning, panStart.x, panStart.y]);
  
  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (isAnalyzing) return;
    e.preventDefault();
    const zoomAmount = 0.1;
    const newZoom = e.deltaY < 0 ? zoom + zoomAmount : zoom - zoomAmount;
    const clampedZoom = Math.max(1, Math.min(newZoom, 5));
    setZoom(clampedZoom);

    if (clampedZoom <= 1) {
      setPosition({ x: 0, y: 0 });
    }
  }, [isAnalyzing, zoom]);
  
  const handleZoomIn = useCallback(() => {
    setZoom(z => Math.min(z + 0.2, 5));
  }, []);
  
  const handleZoomOut = useCallback(() => {
    setZoom(z => {
      const newZoom = Math.max(1, z - 0.2);
      if (newZoom <= 1) {
        setPosition({ x: 0, y: 0 });
      }
      return newZoom;
    });
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleDragEvent = useCallback((e: React.DragEvent<HTMLDivElement>, dragging: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(dragging);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    handleDragEvent(e, false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onImageSelect(file);
    }
  }, [onImageSelect, handleDragEvent]);

  const handleOpenCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setStream(mediaStream);
    } catch (err) {
      console.error("Error accessing camera: ", err);
      alert("Could not access the camera. Please ensure you have granted permission and are not using it elsewhere.");
    }
  }, []);

  const handleCloseCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    setStream(null);
  }, [stream]);

  const handleCapture = useCallback(() => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
            onImageSelect(file);
          }
        }, 'image/jpeg', 0.95);
      }
      handleCloseCamera();
    }
  }, [videoRef, onImageSelect, handleCloseCamera]);
  
  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  if (uploadedImage) {
    return (
      <div className="relative group w-full max-w-md mx-auto">
        <div
          className="w-full rounded-lg overflow-hidden border-2 border-gray-700 bg-gray-800"
          style={{ touchAction: 'none' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        >
          <img
            src={uploadedImage}
            alt="Uploaded plant"
            className="w-full h-auto object-cover block"
            style={{
              transform: `scale(${zoom}) translate(${position.x}px, ${position.y}px)`,
              cursor: isPanning ? 'grabbing' : zoom > 1 ? 'grab' : 'default',
              transition: isPanning ? 'none' : 'transform 0.2s ease-out',
              transformOrigin: 'center center',
            }}
          />
        </div>

        {!isAnalyzing && (
            <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
                <button onClick={handleZoomOut} disabled={zoom <= 1} className="zoom-button" aria-label="Zoom out">-</button>
                <button onClick={handleResetZoom} disabled={zoom <= 1} className="zoom-button" aria-label="Reset zoom">⟲</button>
                <button onClick={handleZoomIn} disabled={zoom >= 5} className="zoom-button" aria-label="Zoom in">+</button>
            </div>
        )}

        <div className={`absolute inset-0 bg-black bg-opacity-60 flex flex-col justify-center items-center text-white rounded-lg transition-opacity duration-300 ${isAnalyzing ? 'opacity-100' : (zoom > 1 ? 'opacity-0 pointer-events-none' : 'opacity-0 group-hover:opacity-100')}`}>
          {isAnalyzing ? (
            <>
               <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
               <p className="mt-4 text-lg font-semibold">Analyzing...</p>
            </>
          ) : (
            <button
              onClick={clearImage}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white font-bold transition-colors"
              disabled={isAnalyzing}
            >
              Choose a different photo
            </button>
          )}
        </div>
      </div>
    );
  }

  if (stream) {
    return (
      <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
        <div className="w-full relative">
          <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg shadow-lg" />
          <div className="absolute inset-0 ring-4 ring-green-500/50 rounded-lg pointer-events-none"></div>
        </div>
        <div className="flex gap-4">
          <button
            onClick={handleCapture}
            className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 rounded-full text-white font-bold transition-colors text-lg"
            aria-label="Take Photo"
          >
            <CameraIcon className="w-6 h-6" />
            <span>Take Photo</span>
          </button>
          <button
            onClick={handleCloseCamera}
            className="px-6 py-3 bg-gray-600 hover:bg-gray-700 rounded-full text-white font-bold transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div
        onClick={handleClick}
        onDragEnter={(e) => handleDragEvent(e, true)}
        onDragLeave={(e) => handleDragEvent(e, false)}
        onDragOver={(e) => handleDragEvent(e, true)}
        onDrop={handleDrop}
        className={`relative w-full border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-300 ${isDragging ? 'border-green-500 bg-gray-800' : 'border-gray-600 hover:border-green-500 hover:bg-gray-800'}`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/*"
        />
        <div className="flex flex-col items-center text-gray-400">
          <UploadIcon className="w-12 h-12 mb-4 text-green-400" />
          <h3 className="text-lg font-semibold text-gray-200">Drop your plant photo here</h3>
          <p className="text-sm">or click to browse</p>
          <p className="text-xs mt-2 text-gray-500">PNG, JPG, or WEBP supported</p>
        </div>
      </div>
      
      <div className="flex items-center w-full">
        <hr className="flex-grow border-t border-gray-700" />
        <span className="px-4 text-gray-500 font-semibold">OR</span>
        <hr className="flex-grow border-t border-gray-700" />
      </div>

      <button
        onClick={handleOpenCamera}
        className="flex items-center gap-3 px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-full text-green-300 font-semibold transition-colors duration-300"
      >
        <CameraIcon className="w-6 h-6" />
        <span>Use Your Camera</span>
      </button>
    </div>
  );
};