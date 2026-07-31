const ButtonUI = ({ title, onClick, buttonType }: { title: string, onClick: () => void, buttonType: string }) => {
    return (
        <button onClick={onClick} className={`
            ${buttonType == "ghost" ? "text-blue-500/90 text-sm font-general font-medium border-0 outline-0 cursor-pointer" : ""}
            ${buttonType == "primary-black" ? "bg-black text-sm font-general font-medium text-white/90 px-4 py-1.5 rounded-lg cursor-pointer" : ""}
            ${buttonType == "primary-white" ? "bg-white text-sm font-general font-medium text-black/90 px-4 py-1.5 rounded-lg cursor-pointer" : ""}
            ${buttonType == "danger" ? "bg-red-500/90 text-sm font-general font-medium text-white/90 px-4 py-2 rounded-lg cursor-pointer" : ""}
            ${buttonType == "success" ? "bg-green-500/90 text-sm font-general font-medium text-white/90 px-4 py-2 rounded-lg cursor-pointer" : ""}
            ${buttonType == "warning" ? "bg-yellow-500/90 text-sm font-general font-medium text-white/90 px-4 py-2 rounded-lg cursor-pointer" : ""}
        `}>
            {title}
        </button>
    )
}

export default ButtonUI;