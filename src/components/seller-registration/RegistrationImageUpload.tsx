'use client';

interface RegistrationImageUploadProps {
  label: string;
  file: File | null;
  isUploading?: boolean;
  isUploaded?: boolean;
  error?: string;
  onSelect: (file: File) => void;
  onClear?: () => void;
}

export default function RegistrationImageUpload({
  label,
  file,
  isUploading = false,
  isUploaded = false,
  error,
  onSelect,
  onClear,
}: RegistrationImageUploadProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      <label className="block text-xs font-bold text-gray-800">
        {label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={isUploading}
          onChange={(event) => {
            const selectedFile = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (selectedFile) onSelect(selectedFile);
          }}
          className="mt-2 block w-full cursor-pointer text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-emerald-800 hover:file:bg-emerald-100"
        />
      </label>
      <p className="mt-2 text-[11px] text-gray-500" aria-live="polite">
        {isUploading
          ? 'Uploading securely…'
          : isUploaded
            ? 'Uploaded securely'
            : file
              ? `${file.name} — will upload when you submit`
              : 'JPG, PNG or WebP · maximum 5 MB'}
      </p>
      {file && !isUploading && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="mt-2 text-[11px] font-bold text-gray-600 underline underline-offset-2"
        >
          Remove image
        </button>
      )}
      {error && (
        <p role="alert" className="mt-1 text-[11px] font-semibold text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
