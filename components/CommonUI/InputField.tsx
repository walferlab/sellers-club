const InputFieldUI = ({value, onChange, maxLength, disabled, placeholder}: {value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; maxLength?: number; disabled?: boolean; placeholder?: string})=> {
    return (
        <input type="text" value={value} onChange={onChange} maxLength={maxLength} disabled={disabled} placeholder={placeholder} className="w-full px-3.5 py-2 rounded-lg border border-zinc-300 bg-zinc-200/80 outline-none text-[14px] text-gray-900 transition-all" />
    )
}

export default InputFieldUI