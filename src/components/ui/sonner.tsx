import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group font-sans"
      position="top-right"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group flex items-center gap-3.5 rounded-full bg-white/95 dark:bg-[#14171F]/95 py-2.5 pl-3.5 pr-7 border border-slate-100/90 dark:border-white/12 shadow-[0_12px_40px_-8px_rgba(0,0,0,0.15),0_2px_8px_-2px_rgba(0,0,0,0.06)] dark:shadow-[0_16px_48px_-8px_rgba(0,0,0,0.6)] backdrop-blur-md text-slate-800 dark:text-zinc-100 transition-all duration-300 ease-out select-none min-w-[280px] max-w-[420px]",
          title: "text-[14px] font-bold tracking-tight text-slate-900 dark:text-zinc-100 leading-tight",
          description: "text-[12.5px] font-normal text-slate-500 dark:text-zinc-400 leading-tight mt-0.5",
          actionButton: "rounded-full bg-slate-950 dark:bg-white px-3 py-1 text-xs font-semibold text-white dark:text-slate-950",
          cancelButton: "rounded-full bg-slate-100 dark:bg-white/10 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
