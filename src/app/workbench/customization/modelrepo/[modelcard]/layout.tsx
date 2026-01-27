export default function ModelCardLayout({ children }: { children: React.ReactNode }) {
    return (
        <>

            <div className="flex flex-col">
                {children}
            </div>
        </>
    )
}