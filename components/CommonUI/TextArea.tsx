const TextAreaUI = ({value, onChange, maxLength, disabled, placeholder, rows = 5}: {value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; maxLength?: number; disabled?: boolean; placeholder?: string, rows?: number})=> {
    return(
        <textarea value={value} onChange={onChange} maxLength={maxLength} disabled={disabled} placeholder={placeholder} rows={rows} className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 bg-zinc-200/80 outline-none text-[14px] text-gray-900 transition-all resize-none" />
    )
}
export default TextAreaUI;