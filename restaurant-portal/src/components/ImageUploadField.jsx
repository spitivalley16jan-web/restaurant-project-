import { useState } from "react";
import { Upload, Image as ImageIcon } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import { inputClass } from "./FormField";

export default function ImageUploadField({
  label = "Food / Restaurant Image",
  value,
  onChange,
  allowFileUpload = true,
}) {
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/jpg", "image/webp"].includes(file.type)) {
      showToast("Please select a PNG, JPG, or WEBP image.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      setUploading(true);
      try {
        const res = await api.post("/api/restaurant/uploads/image", {
          filename: file.name,
          data_url: reader.result,
        });
        onChange(res.data.image_url);
        showToast("Image uploaded successfully.", "success");
      } catch (err) {
        showToast(getErrorMessage(err, "Image upload failed."), "error");
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-cocoa">{label}</label>
        {allowFileUpload && (
          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-peach text-terracotta-dark text-xs font-semibold cursor-pointer hover:bg-peach-deep/60 transition">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? "Uploading..." : "Upload File"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
        )}
      </div>

      <input
        type="text"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://images.unsplash.com/... or upload a file"
        className={inputClass}
      />

      {value ? (
        <div className="relative h-36 rounded-2xl overflow-hidden border border-espresso/10 bg-peach/30">
          <img src={value} alt="Preview" className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="h-24 rounded-2xl border border-dashed border-espresso/15 bg-cream flex items-center justify-center text-xs text-clay gap-2">
          <ImageIcon className="w-4 h-4" /> Image preview will appear here
        </div>
      )}
    </div>
  );
}
