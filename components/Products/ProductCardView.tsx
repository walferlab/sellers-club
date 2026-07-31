"use client";

import { Delete02Icon, FileEditIcon, MoreHorizontalIcon, Share05Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/SupabaseClient";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'INR',
    }).format(amount)
}

export default function ProductCardView({ product, view }: { product: any, view: string }) {
    const router = useRouter();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [menuRef]);

    const handleDelete = async () => {
        setIsDeleting(true);
        const supabase = createClient();
        const { error } = await supabase.from('products').delete().eq('id', product.id);
        
        setIsDeleting(false);
        if (!error) {
            setIsDeleteOpen(false);
            router.refresh();
        } else {
            console.error("Failed to delete:", error);
        }
    };

    const productImageUrl = product.image_urls && product.image_urls.length > 0 
        ? product.image_urls[0] 
        : null;

    return (
        <div className={`
            relative flex p-2
            bg-gray-100 hover:bg-gray-200/60 transition-colors
            border border-gray-300 rounded-xl
            ${view === "grid" ? "flex-col w-full gap-2" : "flex-row w-full items-center gap-4"}
        `}>
            {/* Delete Consent Overlay */}
            {isDeleteOpen && (
                <div className="absolute top-0 left-0 z-40 w-full flex h-full items-center justify-center backdrop-blur-sm bg-white/30 rounded-xl">
                    <div className="bg-zinc-800 rounded-xl w-full max-w-xs p-4 flex flex-col gap-4 shadow-2xl m-2">
                        <p className="text-sm text-gray-100 font-medium font-general text-center">
                            Are you sure you want to delete <br/><span className="font-bold">"{product.title}"</span>?
                        </p>
                        <div className="flex flex-row justify-between gap-3 font-medium font-general">
                            <button 
                                onClick={() => setIsDeleteOpen(false)}
                                disabled={isDeleting}
                                className="w-full text-sm text-gray-800 bg-gray-200 hover:bg-gray-300 rounded-lg px-2 py-1.5 transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleDelete}
                                disabled={isDeleting}
                                className="w-full flex flex-row items-center justify-center gap-1 text-sm text-white bg-red-600 hover:bg-red-700 rounded-lg px-2 py-1.5 transition-colors disabled:opacity-50"
                            >
                                {isDeleting ? (
                                    "Deleting..."
                                ) : (
                                    <>
                                        <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} /> 
                                        Delete
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Thumbnail */}
            <div className={`relative rounded-lg overflow-hidden bg-gray-300 shrink-0
                ${view === "grid" ? "w-full aspect-4/3" : "w-16 h-16"}`}
            >
                {productImageUrl ? (
                    <Image 
                        src={productImageUrl} 
                        alt={product.title} 
                        fill
                        className="object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <HugeiconsIcon icon={Share05Icon} size={24} />
                    </div>
                )}
            </div>
    
            {/* Product Details */}
            <div className={`flex flex-col gap-1 px-1 grow ${view === "grid" ? "mb-1" : ""}`}>
                <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold font-general text-gray-900 line-clamp-1 grow" title={product.title}>
                        {product.title}
                    </p>
                    {view === "list" && (
                        <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${product.is_live ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                            {product.is_live ? 'Live' : 'Draft'}
                        </span>
                    )}
                </div>
                
                <div className="flex items-center gap-2">
                    <p className="text-sm font-medium font-general text-gray-700">
                        {formatCurrency(product.price)}
                    </p>
                    <span className='font-bold text-gray-400 text-xs'>·</span>
                    <p className="text-xs font-medium font-general text-gray-500">
                        {product.views || 0} views
                    </p>
                </div>
            </div>

            {/* Action Menu Toggle Button */}
            <div className={`${view === "grid" ? "absolute top-3 right-3" : "pr-2"}`} ref={menuRef}>
                <button 
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="bg-white/80 hover:bg-white text-gray-700 shadow-sm border border-gray-200 rounded-md px-1.5 py-1 flex items-center justify-center cursor-pointer transition-colors"
                >
                    <HugeiconsIcon icon={MoreHorizontalIcon} size={18} strokeWidth={2} />
                </button>

                {/* Dropdown Menu */}
                {isMenuOpen && (
                    <div className={`absolute z-30 bg-white border border-gray-200 shadow-lg rounded-xl w-40 p-1 text-sm font-medium font-general
                        ${view === "grid" ? "top-10 right-0" : "top-10 right-8"}
                    `}>
                        <Link 
                            href={`/products/${product.id}/edit`} 
                            className="flex flex-row gap-2 items-center hover:bg-gray-100 hover:text-gray-900 px-2 py-1.5 rounded-lg text-gray-600 transition-colors"
                        >
                            <HugeiconsIcon icon={FileEditIcon} size={16} strokeWidth={2} />
                            Edit Product
                        </Link>
                        <Link 
                            href={`/products/${product.id}`} 
                            className="flex flex-row gap-2 items-center hover:bg-gray-100 hover:text-gray-900 px-2 py-1.5 rounded-lg text-gray-600 transition-colors"
                        >
                            <HugeiconsIcon icon={Share05Icon} size={16} strokeWidth={2} />
                            View Product
                        </Link>
                        <button 
                            onClick={() => {
                                setIsMenuOpen(false);
                                setIsDeleteOpen(true);
                            }}
                            className="w-full flex flex-row gap-2 items-center hover:bg-red-50 hover:text-red-700 px-2 py-1.5 rounded-lg text-red-600 transition-colors"
                        >
                            <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} />
                            Delete Product
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}