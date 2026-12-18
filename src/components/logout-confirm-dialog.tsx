import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useLogout } from "@/hooks/use-logout";

/** Asks before logging out of this device, as the mobile app does. */
export function LogoutConfirmDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { logout, loading } = useLogout();
  const confirm = async () => {
    try {
      await logout();
    } catch {
      toast.error("Couldn’t log you out. Please try again.");
    }
  };
  return (
    <AlertDialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
      <AlertDialogContent className="z-[10010]" overlayClassName="z-[10005]">
        <AlertDialogHeader>
          <AlertDialogTitle>Log out of this device?</AlertDialogTitle>
          <AlertDialogDescription>You’ll need to sign in again to access your account.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <Button disabled={loading} onClick={() => void confirm()}>
            {loading ? "Logging out…" : "Log out"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
