import { lazy } from "react";

export const SignupFlow = lazy(() =>
  import("./SignupFlow").then(({ SignupFlow }) => ({ default: SignupFlow })),
);

export const OTPLoginModal = lazy(() =>
  import("./OTPLoginModal").then(({ OTPLoginModal }) => ({ default: OTPLoginModal })),
);

export function AuthModalLoading({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Loading account form"
    >
      <div className="relative w-full max-w-lg rounded-xl bg-white p-8 text-center">
        <button
          type="button"
          className="absolute right-4 top-4"
          aria-label="Close"
          onClick={onClose}
        >
          &times;
        </button>
        <p role="status">Loading account form...</p>
      </div>
    </div>
  );
}
