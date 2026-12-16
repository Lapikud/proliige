import { toast } from "sonner";

export const errorToast = (message: string): void => {
  toast.error(message);
};
