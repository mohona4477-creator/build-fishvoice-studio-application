import { useCallback, useState } from 'react';
import { useDropzone, Accept } from 'react-dropzone';
import { CloudArrowUpIcon, DocumentIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { formatFileSize } from '../../utils/formatFileSize';

interface FileUploadProps {
  accept?: Accept;
  maxSize?: number;
  onFileSelect: (file: File) => void;
  onError?: (error: string) => void;
  label?: string;
  description?: string;
  showPreview?: boolean;
}

export function FileUpload({
  accept = { 'audio/*': ['.wav', '.mp3', '.flac', '.m4a'] },
  maxSize = 50 * 1024 * 1024, // 50MB
  onFileSelect,
  onError,
  label = 'Upload File',
  description = 'Drag and drop or click to browse',
  showPreview = true,
}: FileUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: any[]) => {
      if (rejectedFiles.length > 0) {
        const error = rejectedFiles[0].errors[0];
        if (error.code === 'file-too-large') {
          onError?.(`File is too large. Maximum size is ${formatFileSize(maxSize)}`);
        } else if (error.code === 'file-invalid-type') {
          onError?.('Invalid file type');
        } else {
          onError?.(error.message);
        }
        return;
      }

      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        setSelectedFile(file);
        onFileSelect(file);

        // Create preview for audio files
        if (file.type.startsWith('audio/')) {
          const url = URL.createObjectURL(file);
          setPreview(url);
        }
      }
    },
    [maxSize, onFileSelect, onError]
  );

  const clearFile = useCallback(() => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    setSelectedFile(null);
    setPreview(null);
  }, [preview]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple: false,
  });

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
          ${isDragActive ? 'border-indigo-500 bg-indigo-500/10' : 'border-[#2a2a2a] hover:border-indigo-500/50'}
          ${isDragReject ? 'border-red-500 bg-red-500/10' : ''}
        `}
      >
        <input {...getInputProps()} />
        
        <CloudArrowUpIcon className={`w-12 h-12 mx-auto mb-4 ${isDragActive ? 'text-indigo-500' : 'text-zinc-500'}`} />
        
        <p className="text-white font-medium mb-1">{label}</p>
        <p className="text-zinc-500 text-sm">{description}</p>
        <p className="text-zinc-600 text-xs mt-2">
          Max file size: {formatFileSize(maxSize)}
        </p>
      </div>

      {/* Selected file preview */}
      {selectedFile && showPreview && (
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                <DocumentIcon className="w-5 h-5 text-indigo-500" />
              </div>
              <div>
                <p className="text-white font-medium text-sm truncate max-w-[200px]">
                  {selectedFile.name}
                </p>
                <p className="text-zinc-500 text-xs">
                  {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>
            <button
              onClick={clearFile}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Audio preview */}
          {preview && selectedFile.type.startsWith('audio/') && (
            <audio
              controls
              src={preview}
              className="w-full h-10"
            />
          )}
        </div>
      )}
    </div>
  );
}
