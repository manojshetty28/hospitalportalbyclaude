const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2.5 rounded-[10px] border-[1.5px] px-6 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy disabled:cursor-not-allowed disabled:opacity-60";

export const PRIMARY_BUTTON = `${BUTTON_BASE} border-brand-steel bg-brand-steel text-white hover:bg-steel-dark`;
export const SECONDARY_BUTTON = `${BUTTON_BASE} border-brand-steel bg-white text-steel-dark hover:bg-tint-steel`;
export const DANGER_BUTTON = `${BUTTON_BASE} border-danger bg-danger text-white hover:bg-danger-dark`;
