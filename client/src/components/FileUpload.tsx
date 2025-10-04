import { useState, useRef } from 'react';
import { CloudArrowUpIcon, XMarkIcon, DocumentIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface FileUploadProps {
  onFileSelect?: (file: File) => void;
  onOCRComplete?: (data: { amount?: string; date?: string; description?: string }) => void;
  accept?: string;
  className?: string;
}

export function FileUpload({ onFileSelect, onOCRComplete, accept = 'image/*', className }: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (selectedFile: File) => {
    setFile(selectedFile);
    onFileSelect?.(selectedFile);

    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target?.result as string);
      reader.readAsDataURL(selectedFile);

      // todo: remove mock functionality - Simulate OCR processing
      setIsProcessing(true);
      setOcrProgress(0);
      
      const interval = setInterval(() => {
        setOcrProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsProcessing(false);
            // todo: remove mock functionality
            onOCRComplete?.({
              amount: '1,234.56',
              date: new Date().toISOString().split('T')[0],
              description: 'Business lunch meeting',
            });
            return 100;
          }
          return prev + 10;
        });
      }, 200);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFile(droppedFile);
  };

  const handleClear = () => {
    setFile(null);
    setPreview(null);
    setOcrProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className={cn("space-y-4", className)}>
      {!file ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          className={cn(
            "border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer hover-elevate",
            isDragging ? "border-primary bg-primary/5" : "border-border"
          )}
          onClick={() => fileInputRef.current?.click()}
          data-testid="input-file-upload"
        >
          <CloudArrowUpIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-sm font-medium mb-1">Drop receipt here or click to browse</p>
          <p className="text-xs text-muted-foreground">PNG, JPG up to 10MB</p>
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>
      ) : (
        <div className="border rounded-lg p-4 space-y-3">
          <div className="flex items-start gap-3">
            {preview ? (
              <img src={preview} alt="Receipt preview" className="h-24 w-24 object-cover rounded" />
            ) : (
              <DocumentIcon className="h-24 w-24 text-muted-foreground" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
              {isProcessing && (
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-muted-foreground">Processing with OCR...</p>
                  <Progress value={ocrProgress} className="h-1.5" />
                </div>
              )}
              {ocrProgress === 100 && (
                <p className="text-xs text-primary mt-1">✓ OCR Complete - Fields populated</p>
              )}
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={handleClear}
              data-testid="button-clear-file"
            >
              <XMarkIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
