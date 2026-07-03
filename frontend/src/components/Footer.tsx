import { Aperture } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-white/10 py-8 text-center text-xs text-slate-400">
      <p className="inline-flex items-center gap-2 text-slate-300"><Aperture size={14} className="text-cyan-300" />FocusEdit — Image Processing with OpenCV</p>
      <p className="mt-2">Built for Introduction to Image Processing course</p>
    </footer>
  );
}
