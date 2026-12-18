import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { authService } from "@/utility/auth-service";

/** Log out of all devices, as in the mobile app: every other device signs out, this one stays. */
export default function LogoutAccount({ close, open }: { close: () => void; open: boolean }) {
  const returnFocusRef = useRef(document.activeElement as HTMLElement | null);
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);
  const handleLogout = async () => {
    if (pending.current) return;
    pending.current = true;
    setLoading(true);
    try {
      await authService.logoutOtherDevices();
      toast.success("Logged out of your other devices");
      close();
    } catch {
      toast.error("Couldn’t log out of your other devices. Please try again.");
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };
  return <Dialog open={open} onOpenChange={next => { if (!next && !pending.current) close(); }}>
    <DialogContent showCloseButton={!loading} onCloseAutoFocus={event => {
      event.preventDefault();
      if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
    }}>
      <DialogHeader>
        <DialogTitle>Log out of all other devices?</DialogTitle>
        <DialogDescription>You’ll stay signed in on this device.</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" disabled={loading} onClick={close}>Cancel</Button>
        <Button disabled={loading} onClick={() => void handleLogout()}>{loading ? "Logging out…" : "Log out"}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
