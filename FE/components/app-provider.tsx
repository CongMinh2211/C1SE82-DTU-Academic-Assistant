// Mục đích file: Chia sẻ thông tin tài khoản, thông báo và hộp thoại cho các thành phần giao diện.
"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  studentCode?: string | null;
  cohort?: string | null;
  major?: string | null;
};
type Modal = { title: string; content: ReactNode } | null;
const AppContext = createContext<{
  // Context cung cấp hồ sơ phiên cùng thao tác thông báo và hộp thoại dùng chung.
  user: AppUser | null;
  notify: (s: string) => void;
  showModal: (title: string, content: ReactNode) => void;
  closeModal: () => void;
} | null>(null);
export function AppProvider({
  children,
  user,
}: {
  children: ReactNode;
  user: AppUser | null;
}) {
  // Mỗi lần cập nhật thông báo hoặc hộp thoại sẽ làm các thành phần đang dùng context nhận trạng thái mới.
  const [toast, setToast] = useState(""),
    [modal, setModal] = useState<Modal>(null);
  const showModal = useCallback(
    (title: string, content: ReactNode) => setModal({ title, content }),
    [],
  );
  const closeModal = useCallback(() => setModal(null), []);
  const value = useMemo(
    () => ({ user, notify: setToast, showModal, closeModal }),
    [user, showModal, closeModal],
  );
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      dialog.current
        ?.querySelector<HTMLElement>("input,textarea,select")
        ?.focus();
    } else dialog.current?.close();
  }, [modal]);
  return (
    <AppContext.Provider value={value}>
      {children}
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setToast("")}
          >
            ×
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className="dialog"
        aria-labelledby="dialog-title"
        onCancel={() => setModal(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setModal(null);
        }}
      >
        {modal && (
          <>
            <div className="dialog-heading">
              <h2 id="dialog-title">{modal.title}</h2>
              <button
                className="icon-button"
                type="button"
                aria-label="Đóng cửa sổ"
                onClick={() => setModal(null)}
              >
                ×
              </button>
            </div>
            <div className="dialog-body">{modal.content}</div>
          </>
        )}
      </dialog>
    </AppContext.Provider>
  );
}
export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("AppProvider missing");
  return value;
}
