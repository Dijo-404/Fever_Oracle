import { AlertCircle } from 'lucide-react'

export default function ErrorMessage({ message, className = '' }) {
  return (
    <div className={`flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-destructive ${className}`}>
      <AlertCircle className="h-4 w-4 flex-shrink-0" />
      <p className="text-sm">{message || 'Something went wrong, try again'}</p>
    </div>
  )
}
