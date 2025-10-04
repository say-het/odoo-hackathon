import { FileUpload } from '../FileUpload';

export default function FileUploadExample() {
  return (
    <div className="p-6 max-w-md">
      <FileUpload
        onFileSelect={(file) => console.log('File selected:', file.name)}
        onOCRComplete={(data) => console.log('OCR data:', data)}
      />
    </div>
  );
}
