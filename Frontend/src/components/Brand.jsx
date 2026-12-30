import { Check } from 'lucide-react';
import { SCHOOL_NAME } from '../config/navigation.js';

export default function Brand({ note }) {
  return <span className="brand"><span className="brand-mark"><Check size={20} strokeWidth={3.5} /></span><span className="brand-copy"><strong>{SCHOOL_NAME}</strong>{note && <small>{note}</small>}</span></span>;
}
