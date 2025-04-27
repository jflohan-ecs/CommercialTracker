import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { FileIcon, FolderIcon, UploadIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  label: string;
  description?: string;
  accept: string;
  multiple?: boolean;
  onChange: (files: FileList | null) => void;
  maxFiles?: number;
  required?: boolean;
  className?: string;
}

const FileUpload = ({
  label,
  description,
  accept,
  multiple = false,
  onChange,
  maxFiles = 20,
  required = false,
  className,
}: FileUploadProps) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = e.dataTransfer.files;
      processFiles(files);
      onChange(files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = e.target.files;
      processFiles(files);
      onChange(files);
    }
  };

  const processFiles = (files: FileList) => {
    const fileArray = Array.from(files);
    const newFiles = multiple 
      ? [...selectedFiles, ...fileArray].slice(0, maxFiles)
      : fileArray.slice(0, 1);
    setSelectedFiles(newFiles);
  };

  const removeFile = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const newFiles = [...selectedFiles];
    newFiles.splice(index, 1);
    setSelectedFiles(newFiles);
    
    // Reset the input if all files are removed
    if (newFiles.length === 0 && inputRef.current) {
      inputRef.current.value = "";
    }
    
    // Pass null to onChange if all files are removed, otherwise create a new FileList
    if (newFiles.length === 0) {
      onChange(null);
    } else {
      const dataTransfer = new DataTransfer();
      newFiles.forEach(file => {
        dataTransfer.items.add(file);
      });
      onChange(dataTransfer.files);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div className={cn("space-y-2", className)}>
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <div
        className={cn(
          "file-upload-zone rounded-lg h-40 flex flex-col items-center justify-center p-6 bg-gray-50 cursor-pointer border-2 border-dashed transition-all duration-200",
          dragActive ? "border-primary-500 bg-primary-50" : "border-gray-300 hover:border-primary-500 hover:bg-gray-100",
          selectedFiles.length > 0 && "border-primary-500"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept={accept}
          multiple={multiple}
          onChange={handleFileChange}
          required={required && selectedFiles.length === 0}
        />
        
        {selectedFiles.length === 0 ? (
          <>
            {accept.includes("image") ? (
              <FileIcon className="h-10 w-10 text-gray-400 mb-2" />
            ) : (
              <FolderIcon className="h-10 w-10 text-gray-400 mb-2" />
            )}
            <p className="text-sm text-gray-500 text-center mb-2">
              Drag and drop {label.toLowerCase()} here
            </p>
            <Button 
              variant="secondary" 
              className="bg-primary-500 text-white hover:bg-primary-600"
              size="sm"
              type="button"
            >
              <UploadIcon className="h-4 w-4 mr-2" />
              Browse Files
            </Button>
          </>
        ) : (
          <div className="w-full space-y-2 max-h-32 overflow-y-auto">
            {selectedFiles.map((file, index) => (
              <div 
                key={index} 
                className="flex items-center justify-between bg-white p-2 rounded-md border border-gray-200"
              >
                <div className="flex items-center overflow-hidden">
                  <FileIcon className="h-4 w-4 text-primary-500 flex-shrink-0 mr-2" />
                  <span className="text-sm truncate">{file.name}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => removeFile(index, e)}
                  className="p-1 hover:bg-gray-100 rounded-full"
                >
                  <XIcon className="h-4 w-4 text-gray-500" />
                </button>
              </div>
            ))}
            {multiple && (
              <Button
                variant="outline"
                size="sm"
                className="w-full mt-2"
                onClick={handleClick}
                type="button"
              >
                Add More Files
              </Button>
            )}
          </div>
        )}
      </div>
      {description && (
        <p className="mt-1 text-xs text-gray-500">{description}</p>
      )}
    </div>
  );
};

export default FileUpload;
