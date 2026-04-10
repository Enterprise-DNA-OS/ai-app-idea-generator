import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Auth } from "@/components/auth/Auth";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user?: any) => void;
  flatCard?: boolean;
  additionalText?: string;
  titleSingIn?: string;
  titleSignUp?: string;
}

export const AuthModal = ({
  isOpen,
  onClose,
  onSuccess,
  flatCard,
  additionalText,
  titleSingIn,
  titleSignUp,
}: AuthModalProps) => {
  const handleSuccess = (user?: any) => {
    onSuccess(user);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <Auth
          onSuccess={handleSuccess}
          flatCard={flatCard}
          additionalText={additionalText}
          titleSingIn={titleSingIn}
          titleSignUp={titleSignUp}
        />
      </DialogContent>
    </Dialog>
  );
};
