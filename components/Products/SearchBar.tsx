// components/Products/SearchBar.tsx
"use client";
import { DashboardSquare01Icon, Database01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";

export default function SearchBar() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const currentView = searchParams.get("view") || "grid";
    const currentQuery = searchParams.get("q") || "";

    const [searchTerm, setSearchTerm] = useState(currentQuery);

    useEffect(() => {
        if (searchTerm === currentQuery) return;

        const delayDebounceFn = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());
            if (searchTerm) {
                params.set("q", searchTerm);
            } else {
                params.delete("q");
            }
            
            router.push(`${pathname}?${params.toString()}`, { scroll: false });
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm, currentQuery, pathname, router, searchParams]);

    const handleViewChange = (view: "grid" | "list") => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("view", view);
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
    };

    return (
        <div className="flex flex-row justify-between gap-2">
            <div className="relative max-w-lg w-full">
                <input
                    type="text"
                    placeholder="Search your products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 w-full px-4 py-1.5 rounded-lg font-general font-medium text-sm placeholder:text-gray-400 text-gray-800 border border-gray-200 bg-gray-100 outline-0 focus:border-gray-400 focus:border"
                />
                <HugeiconsIcon icon={Search01Icon} className="absolute top-1/2 -translate-y-1/2 left-2 w-4 h-4 text-gray-500" />
            </div>

            <div className="flex flex-row gap-1">
                <button
                    className={`w-fit h-fit text-gray-500 hover:bg-gray-100 p-1 rounded-md border-0 cursor-pointer ${currentView === "grid" ? "bg-gray-200/80 text-gray-900" : ""}`}
                    onClick={() => handleViewChange("grid")}
                >
                    <HugeiconsIcon icon={DashboardSquare01Icon} className="w-5 h-5" />
                </button>
                <button
                    className={`w-fit h-fit text-gray-500 hover:bg-gray-100 p-1 rounded-md border-0 cursor-pointer ${currentView === "list" ? "bg-gray-200/80 text-gray-900" : ""}`}
                    onClick={() => handleViewChange("list")}
                >
                    <HugeiconsIcon icon={Database01Icon} className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
}